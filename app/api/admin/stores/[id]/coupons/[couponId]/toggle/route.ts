// app/api/admin/stores/[id]/coupons/[couponId]/toggle/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// PUT: クーポンのアクティブ状態をトグル
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; couponId: string }> }
) {
  try {
    const { id, couponId } = await params;
    const storeId = id;
    const couponIdNum = parseInt(couponId, 10);

    if (isNaN(couponIdNum)) {
      return NextResponse.json(
        { error: '無効なクーポンIDです' },
        { status: 400 }
      );
    }

    // クーポン存在確認
    const existingCoupon = await prisma.coupon.findFirst({
      where: {
        id: couponIdNum,
        storeId,
      },
    });

    if (!existingCoupon) {
      return NextResponse.json(
        { error: 'クーポンが見つかりません' },
        { status: 404 }
      );
    }

    const now = new Date();
    const isCurrentlyActive = !existingCoupon.validUntil || new Date(existingCoupon.validUntil) >= now;
    const nextValidUntil = isCurrentlyActive ? new Date(now.getTime() - 1000) : null;

    // トグル
    const updatedCoupon = await prisma.coupon.update({
      where: { id: couponIdNum },
      data: {
        validUntil: nextValidUntil,
      },
    });

    return NextResponse.json({
      message: nextValidUntil ? 'クーポンを無効化しました' : 'クーポンを有効化しました',
      isActive: !nextValidUntil,
    });
  } catch (error) {
    console.error('Coupon toggle error:', error);
    return NextResponse.json(
      { error: 'ステータスの変更に失敗しました' },
      { status: 500 }
    );
  }
}
