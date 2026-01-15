// app/api/admin/stores/[id]/coupons/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';

// GET: クーポン一覧取得
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const storeId = id;

    const specialDates = await prisma.couponSpecialDate.findMany({
      where: { storeId },
      orderBy: { date: 'asc' },
    });

    const coupons = await prisma.coupon.findMany({
      where: { storeId },
      include: {
        weeklyRules: true,
        usedByUsers: {
          select: {
            usedCount: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const formattedCoupons = coupons.map((coupon) => ({
      id: coupon.id,
      code: coupon.code,
      title: coupon.title,
      description: coupon.description,
      maxUsesPerUser: coupon.maxUsesPerUser,
      maxUsesTotal: coupon.maxUsesTotal,
      validUntil: coupon.validUntil?.toISOString() ?? null,
      expiresAt: coupon.validUntil?.toISOString() ?? null,
      status: getStatus(coupon),
      isActive: getStatus(coupon) === 'active',
      usageCount: coupon.usedByUsers.reduce((sum, usage) => sum + (usage.usedCount || 0), 0),
      weeklyRules: coupon.weeklyRules,
      specialDates,
      createdAt: coupon.createdAt.toISOString(),
    }));

    return NextResponse.json(formattedCoupons);
  } catch (error) {
    console.error('Coupons fetch error:', error);
    return NextResponse.json(
      { error: 'クーポンの取得に失敗しました' },
      { status: 500 }
    );
  }
}

// POST: クーポン作成
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const storeId = id;

    // 店舗存在確認
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      return NextResponse.json(
        { error: '店舗が見つかりません' },
        { status: 404 }
      );
    }

    let body: any;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          error: 'JSONの形式が不正です',
          message: 'Content-Type: application/json と正しいJSON（キーは""で囲む）で送信してください',
        },
        { status: 400 }
      );
    }

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'リクエストボディが不正です' },
        { status: 400 }
      );
    }

    const {
      title,
      description,
      maxUsesPerUser,
      maxUsesTotal,
      validUntil,
      expiresAt,
      weeklyRules,
      specialDates,
    } = body;

    const validUntilInput = validUntil !== undefined ? validUntil : expiresAt;
    if (validUntilInput) {
      const parsed = new Date(validUntilInput);
      if (isNaN(parsed.getTime())) {
        return NextResponse.json(
          { error: '有効期限の日付形式が不正です' },
          { status: 400 }
        );
      }
    }

    // バリデーション
    if (!title) {
      return NextResponse.json(
        { error: 'タイトルは必須です' },
        { status: 400 }
      );
    }

    const MAX_CODE_RETRY = 3;
    let coupon: any = null;

    for (let attempt = 0; attempt < MAX_CODE_RETRY; attempt++) {
      const lastCoupon = await prisma.coupon.findFirst({
        // NOTE: schema.prisma では Coupon.code がグローバルで @unique。
        // storeId で絞ると他店舗と衝突して P2002 になり 500 になるため、全体の最大値から採番する。
        orderBy: { code: 'desc' },
        select: { code: true },
      });

      const nextCode = (lastCoupon?.code ?? 100000) + 1;
      try {
        coupon = await prisma.coupon.create({
          data: {
            storeId,
            code: nextCode,
            title,
            description: description ?? null,
            maxUsesPerUser: maxUsesPerUser ?? 1,
            maxUsesTotal: maxUsesTotal ?? null,
            validUntil: validUntilInput ? new Date(validUntilInput) : null,
          },
        });
        break;
      } catch (error) {
        // code 一意制約に当たったら再試行
        // NOTE: serverless/バンドル環境で instanceof が効かないケースがあるため code で判定する
        if ((error as any)?.code === 'P2002') {
          continue;
        }
        throw error;
      }
    }

    if (!coupon) {
      return NextResponse.json(
        { error: 'クーポンコードが重複しました。もう一度お試しください' },
        { status: 409 }
      );
    }

    // 週ルール追加
    if (weeklyRules && Array.isArray(weeklyRules)) {
      await prisma.couponWeeklyRule.createMany({
        data: weeklyRules.map((rule: any) => ({
          couponId: coupon.id,
          weekday: rule.weekday ?? rule.dayOfWeek,
          startTime: rule.startTime,
          endTime: rule.endTime,
        })),
      });
    }

    // 特別日追加
    if (specialDates && Array.isArray(specialDates)) {
      await prisma.couponSpecialDate.createMany({
        data: specialDates.map((date: any) => ({
          storeId,
          date: new Date(date.date),
          startTime: date.startTime ?? null,
          endTime: date.endTime ?? null,
        })),
      });
    }

    return NextResponse.json(
      {
        message: 'クーポンを作成しました',
        coupon: {
          id: coupon.id,
          title: coupon.title,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Coupon create error:', error);
    return NextResponse.json(
      { error: 'クーポンの作成に失敗しました' },
      { status: 500 }
    );
  }
}

// ステータス判定
function getStatus(coupon: any): 'active' | 'inactive' | 'expired' {
  if (coupon.validUntil && new Date(coupon.validUntil) < new Date()) return 'expired';
  return 'active';
}
