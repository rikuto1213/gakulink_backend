// app/api/admin/stores/[id]/coupons/[couponId]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// PUT: クーポン更新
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

    const body = await request.json();
    const {
      title,
      description,
      discountType,
      discountValue,
      targetType,
      targetDetails,
      requiresStudentId,
      maxUsesPerUser,
      expiresAt,
      isActive,
    } = body;

    // クーポン更新
    const updatedCoupon = await prisma.coupon.update({
      where: { id: couponId },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(discountType && { discountType }),
        ...(discountValue && { discountValue }),
        ...(targetType && { targetType }),
        ...(targetDetails !== undefined && { targetDetails }),
        ...(requiresStudentId !== undefined && { requiresStudentId }),
        ...(maxUsesPerUser !== undefined && { maxUsesPerUser }),
        ...(expiresAt !== undefined && { expiresAt: expiresAt ? new Date(expiresAt) : null }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    return NextResponse.json({
      message: 'クーポンを更新しました',
      coupon: updatedCoupon,
    });
  } catch (error) {
    console.error('Coupon update error:', error);
    return NextResponse.json(
      { error: 'クーポンの更新に失敗しました' },
      { status: 500 }
    );
  }
}

// DELETE: クーポン削除
export async function DELETE(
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

    // 関連データを削除
    await prisma.couponUsed.deleteMany({
      where: { couponId },
    });

    await prisma.couponWeeklyRule.deleteMany({
      where: { couponId },
    });

    await prisma.couponSpecialDate.deleteMany({
      where: { couponId },
    });

    // クーポン削除
    await prisma.coupon.delete({
      where: { id: couponId },
    });

    return NextResponse.json({
      message: 'クーポンを削除しました',
    });
  } catch (error) {
    console.error('Coupon delete error:', error);
    return NextResponse.json(
      { error: 'クーポンの削除に失敗しました' },
      { status: 500 }
    );
  }
}
