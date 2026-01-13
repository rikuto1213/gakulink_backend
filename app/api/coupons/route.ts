// app/api/coupons/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET: クーポン一覧取得
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const storeId = searchParams.get('storeId');
    const isValid = searchParams.get('isValid');

    const where: any = {};

    if (storeId) {
      where.storeId = storeId;
    }

    if (isValid === 'true') {
      where.validUntil = {
        gte: new Date(),
      };
    }

    const coupons = await prisma.coupon.findMany({
      where,
      include: {
        store: true,
        weeklyRules: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(coupons);
  } catch (error) {
    console.error('Get coupons error:', error);
    return NextResponse.json(
      { error: 'クーポンの取得に失敗しました' },
      { status: 500 }
    );
  }
}

// POST: クーポン作成
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      code,
      title,
      description,
      validUntil,
      storeId,
      maxUsesPerUser,
      maxUsesTotal,
      weeklyRules,
    } = body;

    // バリデーション
    if (!code || !title || !storeId) {
      return NextResponse.json(
        { error: '必須項目を入力してください' },
        { status: 400 }
      );
    }

    // トランザクションでクーポンと週間ルールを作成
    const coupon = await prisma.$transaction(async (tx: any) => {
      const newCoupon = await tx.coupon.create({
        data: {
          code,
          title,
          description: description || null,
          validUntil: validUntil ? new Date(validUntil) : null,
          storeId,
          maxUsesPerUser: maxUsesPerUser || 1,
          maxUsesTotal: maxUsesTotal || null,
        },
      });

      // 週間ルールがあれば作成
      if (weeklyRules && weeklyRules.length > 0) {
        await tx.couponWeeklyRule.createMany({
          data: weeklyRules.map((rule: any) => ({
            couponId: newCoupon.id,
            weekday: rule.weekday,
            startTime: rule.startTime || null,
            endTime: rule.endTime || null,
          })),
        });
      }

      return newCoupon;
    });

    return NextResponse.json(coupon);
  } catch (error) {
    console.error('Create coupon error:', error);
    return NextResponse.json(
      { error: 'クーポンの作成に失敗しました' },
      { status: 500 }
    );
  }
}