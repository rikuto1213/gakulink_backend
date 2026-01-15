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

    // クーポン存在確認
    const existingCoupon = await prisma.coupon.findFirst({
      where: {
        id: couponId,
        storeId,
      },
    });

    if (!existingCoupon) {
      return NextResponse.json(
        { error: 'クーポンが見つかりません' },
        { status: 404 }
      );
    }

    // 期限切れチェック
    if (existingCoupon.expiresAt && new Date(existingCoupon.expiresAt) < new Date()) {
      return NextResponse.json(
        { error: '期限切れのクーポンは有効化できません' },
        { status: 400 }
      );
    }

    // トグル
    const updatedCoupon = await prisma.coupon.update({
      where: { id: couponId },
      data: {
        isActive: !existingCoupon.isActive,
      },
    });

    return NextResponse.json({
      message: updatedCoupon.isActive ? 'クーポンを有効化しました' : 'クーポンを無効化しました',
      isActive: updatedCoupon.isActive,
    });
  } catch (error) {
    console.error('Coupon toggle error:', error);
    return NextResponse.json(
      { error: 'ステータスの変更に失敗しました' },
      { status: 500 }
    );
  }
}
