// app/api/users/used-coupons/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET: ユーザーの使用済みクーポン統計を取得
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'ユーザーIDが必要です' },
        { status: 400 }
      );
    }

    // groupByを使用してクーポンごとの使用回数を集計
    const usedCouponsStats = await prisma.couponUsed.groupBy({
      by: ['couponId', 'userId'],
      where: {
        userId: userId,
      },
      _sum: {
        usedCount: true,
      },
      _max: {
        usedAt: true,
      },
    });

    // クーポンの詳細情報を取得
    const couponIds = usedCouponsStats.map((stat) => stat.couponId);
    const coupons = await prisma.coupon.findMany({
      where: {
        id: {
          in: couponIds,
        },
      },
      include: {
        store: {
          select: {
            id: true,
            name: true,
            category: true,
            image: true,
            location: true,
          },
        },
        weeklyRules: true,
      },
    });

    // 統計データとクーポン情報を結合
    const usedCoupons = usedCouponsStats.map((stat) => {
      const coupon = coupons.find((c) => c.id === stat.couponId);
      return {
        couponId: stat.couponId,
        usedCount: stat._sum.usedCount || 0,
        lastUsedAt: stat._max.usedAt,
        coupon: coupon
          ? {
              id: coupon.id,
              code: coupon.code,
              title: coupon.title,
              description: coupon.description,
              validUntil: coupon.validUntil,
              maxUsesPerUser: coupon.maxUsesPerUser,
              maxUsesTotal: coupon.maxUsesTotal,
              store: coupon.store,
              weeklyRules: coupon.weeklyRules,
            }
          : null,
      };
    });

    // 使用回数の多い順にソート
    usedCoupons.sort((a, b) => b.usedCount - a.usedCount);

    // 統計サマリーを計算
    const totalUsedCoupons = usedCoupons.length;
    const totalUsageCount = usedCoupons.reduce((sum, item) => sum + item.usedCount, 0);

    return NextResponse.json({
      success: true,
      data: {
        usedCoupons,
        summary: {
          totalUniqueCoupons: totalUsedCoupons,
          totalUsageCount: totalUsageCount,
        },
      },
    });
  } catch (error) {
    console.error('Get used coupons error:', error);
    return NextResponse.json(
      { error: '使用済みクーポンの取得に失敗しました' },
      { status: 500 }
    );
  }
}
