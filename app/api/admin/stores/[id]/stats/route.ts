// app/api/admin/stores/[id]/stats/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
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

    // クーポン統計
    const totalCoupons = await prisma.coupon.count({
      where: { storeId },
    });

    const activeCoupons = await prisma.coupon.count({
      where: {
        storeId,
        OR: [
          { validUntil: null },
          { validUntil: { gte: new Date() } },
        ],
      },
    });

    // 使用履歴統計
    const totalUsage = await prisma.couponUsed.aggregate({
      where: {
        coupon: {
          storeId,
        },
      },
      _sum: {
        usedCount: true,
      },
    });

    // 今月の使用回数
    const thisMonth = new Date();
    thisMonth.setDate(1);
    thisMonth.setHours(0, 0, 0, 0);

    const thisMonthUsage = await prisma.couponUsed.aggregate({
      where: {
        coupon: {
          storeId,
        },
        usedAt: {
          gte: thisMonth,
        },
      },
      _sum: {
        usedCount: true,
      },
    });

    // お気に入り数
    const favoriteCount = await prisma.favorite.count({
      where: { storeId },
    });

    // 人気クーポンランキング
    const popularCoupons = await prisma.coupon.findMany({
      where: { storeId },
      include: {
        usedByUsers: {
          select: {
            usedCount: true,
          },
        },
      },
      orderBy: {
        totalUsedCount: 'desc',
      },
      take: 5,
    });

    const ranking = popularCoupons.map((coupon) => ({
      id: coupon.id,
      title: coupon.title,
      totalUsage: coupon.usedByUsers.reduce((sum, usage) => sum + (usage.usedCount || 0), 0),
    }));

    // 最近の使用履歴
    const recentUsage = await prisma.couponUsed.findMany({
      where: {
        coupon: {
          storeId,
        },
      },
      include: {
        coupon: {
          select: {
            title: true,
          },
        },
        user: {
          select: {
            email: true,
          },
        },
      },
      orderBy: {
        usedAt: 'desc',
      },
      take: 10,
    });

    const stats = {
      totalCoupons,
      activeCoupons,
      totalUsage: totalUsage._sum.usedCount || 0,
      thisMonthUsage: thisMonthUsage._sum.usedCount || 0,
      favoriteCount,
      viewCount: 0, // TODO: 実装時に追加
      ranking,
      recentUsage: recentUsage.map((usage) => ({
        id: usage.id,
        couponTitle: usage.coupon.title,
        date: usage.usedAt ? usage.usedAt.toISOString() : null,
        user: usage.user.email,
        count: usage.usedCount,
      })),
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Stats fetch error:', error);
    return NextResponse.json(
      { error: '統計情報の取得に失敗しました' },
      { status: 500 }
    );
  }
}
