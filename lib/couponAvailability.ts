type Weekday = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';

type WeeklyRule = {
  weekday: Weekday;
  startTime: string | null;
  endTime: string | null;
};

type SpecialDateRule = {
  date: Date;
  startTime: string | null;
  endTime: string | null;
};

type AvailabilityResult = {
  isAvailable: boolean;
  reason?: string;
  appliedRule?:
    | { kind: 'specialDate'; dateKey: string; startTime: string | null; endTime: string | null }
    | { kind: 'weekly'; weekday: Weekday; startTime: string | null; endTime: string | null; source: 'coupon' | 'store' }
    | { kind: 'storeDefault'; startTime: string | null; endTime: string | null }
    | { kind: 'none' };
};

const JST_OFFSET_MINUTES = 9 * 60;

function pad2(v: number) {
  return v.toString().padStart(2, '0');
}

function toJstDate(date: Date) {
  return new Date(date.getTime() + JST_OFFSET_MINUTES * 60_000);
}

function getJstParts(date: Date) {
  const jst = toJstDate(date);
  // NOTE: jst は UTC に +9h した Date なので、UTC getter を使う
  const year = jst.getUTCFullYear();
  const month = jst.getUTCMonth() + 1;
  const day = jst.getUTCDate();
  const weekdayIndex = jst.getUTCDay(); // 0=Sun
  const hours = jst.getUTCHours();
  const minutes = jst.getUTCMinutes();
  const dateKey = `${year}-${pad2(month)}-${pad2(day)}`;
  return { dateKey, weekdayIndex, hours, minutes };
}

function weekdayFromIndex(idx: number): Weekday {
  switch (idx) {
    case 1:
      return 'MON';
    case 2:
      return 'TUE';
    case 3:
      return 'WED';
    case 4:
      return 'THU';
    case 5:
      return 'FRI';
    case 6:
      return 'SAT';
    default:
      return 'SUN';
  }
}

function parseTimeToMinutes(time: string): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time.trim());
  if (!m) return null;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

function isWithinWindow(nowMinutes: number, startMinutes: number, endMinutes: number): boolean {
  // 同値はOK
  if (startMinutes === endMinutes) return true;

  // 通常 (例 10:00-18:00)
  if (startMinutes < endMinutes) {
    return nowMinutes >= startMinutes && nowMinutes <= endMinutes;
  }

  // 日跨ぎ (例 22:00-02:00)
  return nowMinutes >= startMinutes || nowMinutes <= endMinutes;
}

function findSpecialDateRuleForToday(specialDates: SpecialDateRule[], todayKey: string): SpecialDateRule | null {
  for (const d of specialDates) {
    const key = getJstParts(d.date).dateKey;
    if (key === todayKey) return d;
  }
  return null;
}

export function getCouponAvailabilityNow(params: {
  now?: Date;
  storeDefaultStartTime: string | null;
  storeDefaultEndTime: string | null;
  couponWeeklyRules: WeeklyRule[];
  storeWeeklyRules: WeeklyRule[];
  specialDates: SpecialDateRule[];
}): AvailabilityResult {
  const now = params.now ?? new Date();
  const { dateKey, weekdayIndex, hours, minutes } = getJstParts(now);
  const weekday = weekdayFromIndex(weekdayIndex);
  const nowMinutes = hours * 60 + minutes;

  const special = findSpecialDateRuleForToday(params.specialDates, dateKey);
  if (special) {
    const start = special.startTime;
    const end = special.endTime;

    if (start === null && end === null) {
      return {
        isAvailable: true,
        appliedRule: { kind: 'specialDate', dateKey, startTime: start, endTime: end },
      };
    }

    if (!start || !end) {
      return {
        isAvailable: false,
        reason: '本日はクーポン利用時間の設定が不完全なため利用できません',
        appliedRule: { kind: 'specialDate', dateKey, startTime: start, endTime: end },
      };
    }

    const startMin = parseTimeToMinutes(start);
    const endMin = parseTimeToMinutes(end);
    if (startMin === null || endMin === null) {
      return {
        isAvailable: false,
        reason: '本日はクーポン利用時間の形式が不正なため利用できません',
        appliedRule: { kind: 'specialDate', dateKey, startTime: start, endTime: end },
      };
    }

    const ok = isWithinWindow(nowMinutes, startMin, endMin);
    return {
      isAvailable: ok,
      reason: ok ? undefined : `本日の利用可能時間外です（${start}〜${end}）`,
      appliedRule: { kind: 'specialDate', dateKey, startTime: start, endTime: end },
    };
  }

  const couponRule = params.couponWeeklyRules.find((r) => r.weekday === weekday) ?? null;
  const storeRule = params.storeWeeklyRules.find((r) => r.weekday === weekday) ?? null;
  const appliedWeekly = couponRule ?? storeRule;
  const weeklySource: 'coupon' | 'store' = couponRule ? 'coupon' : 'store';

  if (appliedWeekly) {
    const start = appliedWeekly.startTime;
    const end = appliedWeekly.endTime;

    if (start === null && end === null) {
      return {
        isAvailable: true,
        appliedRule: { kind: 'weekly', weekday, startTime: start, endTime: end, source: weeklySource },
      };
    }

    if (!start || !end) {
      return {
        isAvailable: false,
        reason: '本日のクーポン利用時間の設定が不完全なため利用できません',
        appliedRule: { kind: 'weekly', weekday, startTime: start, endTime: end, source: weeklySource },
      };
    }

    const startMin = parseTimeToMinutes(start);
    const endMin = parseTimeToMinutes(end);
    if (startMin === null || endMin === null) {
      return {
        isAvailable: false,
        reason: '本日のクーポン利用時間の形式が不正なため利用できません',
        appliedRule: { kind: 'weekly', weekday, startTime: start, endTime: end, source: weeklySource },
      };
    }

    const ok = isWithinWindow(nowMinutes, startMin, endMin);
    return {
      isAvailable: ok,
      reason: ok ? undefined : `利用可能時間外です（${start}〜${end}）`,
      appliedRule: { kind: 'weekly', weekday, startTime: start, endTime: end, source: weeklySource },
    };
  }

  const defaultStart = params.storeDefaultStartTime;
  const defaultEnd = params.storeDefaultEndTime;
  if (defaultStart && defaultEnd) {
    const startMin = parseTimeToMinutes(defaultStart);
    const endMin = parseTimeToMinutes(defaultEnd);

    if (startMin === null || endMin === null) {
      return {
        isAvailable: false,
        reason: '店舗のデフォルト利用時間の形式が不正なため利用できません',
        appliedRule: { kind: 'storeDefault', startTime: defaultStart, endTime: defaultEnd },
      };
    }

    const ok = isWithinWindow(nowMinutes, startMin, endMin);
    return {
      isAvailable: ok,
      reason: ok ? undefined : `利用可能時間外です（${defaultStart}〜${defaultEnd}）`,
      appliedRule: { kind: 'storeDefault', startTime: defaultStart, endTime: defaultEnd },
    };
  }

  return { isAvailable: true, appliedRule: { kind: 'none' } };
}
