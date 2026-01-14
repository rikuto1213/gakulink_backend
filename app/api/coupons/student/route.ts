// app/api/coupons/student/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/coupons/student
 * 学生専用クーポンを取得（タイトルに「学割」「学生」を含むクーポン）
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeStore = searchParams.get('includeStore') === 'true';
    const isActive = searchParams.get('isActive') !== 'false'; // デフォルトtrue
    const userId = searchParams.get('userId');

    // 学生向けクーポンの検索条件
    const where: any = {
      OR: [
        { title: { contains: '学割', mode: 'insensitive' } },
        { title: { contains: '学生', mode: 'insensitive' } },
        { description: { contains: '学割', mode: 'insensitive' } },
        { description: { contains: '学生', mode: 'insensitive' } },
      ],
    };

    // 有効期限チェック
    if (isActive) {
      where.OR.push({
        AND: [
          { validUntil: null },
        ],
      });
      where.OR.push({
        AND: [
          { validUntil: { gte: new Date() } },
        ],
      });
    }

    // クーポンを取得
    const coupons = await prisma.coupon.findMany({
      where,
      include: {
        store: includeStore,
        usedByUsers: userId ? {
          where: {
            userId: userId,
          },
        } : false,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // 各クーポンに追加情報を付与
    const couponsWithInfo = coupons.map((coupon: any) => {
      const remainingTotal = coupon.maxUsesTotal 
        ? coupon.maxUsesTotal - coupon.totalUsedCount 
        : null;
      
      const userUsage = coupon.usedByUsers?.[0];
      const userUsedCount = userUsage?.usedCount || 0;
      const remainingPerUser = coupon.maxUsesPerUser - userUsedCount;
      
      const canUse = (remainingTotal === null || remainingTotal > 0) && 
                     remainingPerUser > 0 &&
                     (coupon.validUntil === null || new Date(coupon.validUntil) >= new Date());

      // 店舗情報に距離を追加（TODO: 位置情報から計算）
      if (coupon.store) {
        coupon.store = {
          ...coupon.store,
          distance: undefined, // 位置情報があれば計算
        };
      }

      return {
        ...coupon,
        remainingTotal,
        userUsedCount,
        remainingPerUser,
        canUse,
      };
    });

    return NextResponse.json({
      coupons: couponsWithInfo,
      total: couponsWithInfo.length,
    });
  } catch (error) {
    console.error('Get student coupons error:', error);
    return NextResponse.json(
      { error: '学生専用クーポンの取得に失敗しました' },
      { status: 500 }
    );
  }
}
