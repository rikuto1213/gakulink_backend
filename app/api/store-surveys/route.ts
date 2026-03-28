import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const APP_VISIT_TRIGGER_OPTIONS = new Set([
  'はい、このアプリを見て初めて来店した。',
  '以前から知っていたが、このアプリが後押しになった',
  'たまたま来店し、ついでにクーポンを使った',
  'アプリは関係なく来店した。',
]);

const STORE_VISIT_COUNT_OPTIONS = new Set([
  '初めて',
  '2回目',
  '3回目',
]);

const NO_APP_VISIT_LIKELIHOOD_OPTIONS = new Set([
  '来なかったと思う。',
  'たぶん来なかった',
  'たぶん来ていた',
  '来ていたと思う。',
]);

const STORE_DISCOVERY_SOURCE_OPTIONS = new Set([
  'GakuLink',
  'Google マップ',
  'SNS( instagram / TikTok)',
  '友人/知人',
  '通りがかり',
  'その他',
]);

type SurveyAnswerSummary = {
  answer: string;
  count: number;
};

type SurveySummaryRecord = {
  appVisitTrigger: string;
  storeVisitCount: string;
  noAppVisitLikelihood: string;
  storeDiscoverySource: string;
};

function buildSummary(items: string[], options: string[]): SurveyAnswerSummary[] {
  return options.map((option) => ({
    answer: option,
    count: items.filter((item) => item === option).length,
  }));
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const storeId = searchParams.get('storeId');
    const couponId = searchParams.get('couponId');

    if (!storeId) {
      return NextResponse.json(
        { error: '店舗IDが必要です' },
        { status: 400 }
      );
    }

    const surveys = await prisma.storeVisitSurvey.findMany({
      where: {
        storeId,
        ...(couponId ? { couponId: Number(couponId) } : {}),
      },
      include: {
        coupon: {
          select: {
            id: true,
            title: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        surveys,
        total: surveys.length,
        summary: {
          appVisitTrigger: buildSummary(
            surveys.map((survey: SurveySummaryRecord) => survey.appVisitTrigger),
            Array.from(APP_VISIT_TRIGGER_OPTIONS)
          ),
          storeVisitCount: buildSummary(
            surveys.map((survey: SurveySummaryRecord) => survey.storeVisitCount),
            Array.from(STORE_VISIT_COUNT_OPTIONS)
          ),
          noAppVisitLikelihood: buildSummary(
            surveys.map((survey: SurveySummaryRecord) => survey.noAppVisitLikelihood),
            Array.from(NO_APP_VISIT_LIKELIHOOD_OPTIONS)
          ),
          storeDiscoverySource: buildSummary(
            surveys.map((survey: SurveySummaryRecord) => survey.storeDiscoverySource),
            Array.from(STORE_DISCOVERY_SOURCE_OPTIONS)
          ),
        },
      },
    });
  } catch (error) {
    console.error('Get store surveys error:', error);
    return NextResponse.json(
      { error: 'アンケート結果の取得に失敗しました' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      userId,
      storeId,
      couponId,
      appVisitTrigger,
      storeVisitCount,
      noAppVisitLikelihood,
      storeDiscoverySource,
      storeDiscoverySourceOtherText,
    } = body;

    if (!userId || !storeId || !couponId) {
      return NextResponse.json(
        { error: 'ユーザーID、店舗ID、クーポンIDが必要です' },
        { status: 400 }
      );
    }

    if (!APP_VISIT_TRIGGER_OPTIONS.has(appVisitTrigger)) {
      return NextResponse.json(
        { error: '設問1の回答が不正です' },
        { status: 400 }
      );
    }

    if (!STORE_VISIT_COUNT_OPTIONS.has(storeVisitCount)) {
      return NextResponse.json(
        { error: '設問2の回答が不正です' },
        { status: 400 }
      );
    }

    if (!NO_APP_VISIT_LIKELIHOOD_OPTIONS.has(noAppVisitLikelihood)) {
      return NextResponse.json(
        { error: '設問3の回答が不正です' },
        { status: 400 }
      );
    }

    if (!STORE_DISCOVERY_SOURCE_OPTIONS.has(storeDiscoverySource)) {
      return NextResponse.json(
        { error: '設問4の回答が不正です' },
        { status: 400 }
      );
    }

    if (storeDiscoverySource === 'その他' && !String(storeDiscoverySourceOtherText || '').trim()) {
      return NextResponse.json(
        { error: 'その他を選択した場合は内容を入力してください' },
        { status: 400 }
      );
    }

    const [user, store, coupon] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { id: true } }),
      prisma.store.findUnique({ where: { id: storeId }, select: { id: true } }),
      prisma.coupon.findUnique({ where: { id: Number(couponId) }, select: { id: true, storeId: true } }),
    ]);

    if (!user) {
      return NextResponse.json(
        { error: 'ユーザーが見つかりません' },
        { status: 404 }
      );
    }

    if (!store) {
      return NextResponse.json(
        { error: '店舗が見つかりません' },
        { status: 404 }
      );
    }

    if (!coupon) {
      return NextResponse.json(
        { error: 'クーポンが見つかりません' },
        { status: 404 }
      );
    }

    if (coupon.storeId && coupon.storeId !== storeId) {
      return NextResponse.json(
        { error: '店舗とクーポンの組み合わせが不正です' },
        { status: 400 }
      );
    }

    const survey = await prisma.storeVisitSurvey.create({
      data: {
        userId,
        storeId,
        couponId: Number(couponId),
        appVisitTrigger,
        storeVisitCount,
        noAppVisitLikelihood,
        storeDiscoverySource,
        storeDiscoverySourceOtherText: String(storeDiscoverySourceOtherText || '').trim() || null,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'アンケートを送信しました',
      data: survey,
    });
  } catch (error) {
    console.error('Create store survey error:', error);
    return NextResponse.json(
      { error: 'アンケートの送信に失敗しました' },
      { status: 500 }
    );
  }
}