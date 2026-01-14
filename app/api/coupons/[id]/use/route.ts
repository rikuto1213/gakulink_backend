// app/api/coupons/[id]/use/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const couponId = parseInt(id);
    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json(
        { error: 'ユーザーIDが必要です' },
        { status: 400 }
      );
    }

    // クーポンの存在確認
    const coupon = await prisma.coupon.findUnique({
      where: { id: couponId },
    });

    if (!coupon) {
      return NextResponse.json(
        { error: 'クーポンが見つかりません' },
        { status: 404 }
      );
    }

    // 有効期限チェック
    if (coupon.validUntil && new Date() > coupon.validUntil) {
      return NextResponse.json(
        { error: 'このクーポンは有効期限が切れています' },
        { status: 400 }
      );
    }

    // 既存の使用履歴を確認
    const existingUsage = await prisma.couponUsed.findUnique({
      where: {
        userId_couponId: {
          userId,
          couponId,
        },
      },
    });

    if (existingUsage) {
      // 使用回数チェック
      if (existingUsage.usedCount >= coupon.maxUsesPerUser) {
        return NextResponse.json(
          { error: 'このクーポンは使用回数の上限に達しています' },
          { status: 400 }
        );
      }

      // 使用回数を増やす
      const updated = await prisma.couponUsed.update({
        where: {
          userId_couponId: {
            userId,
            couponId,
          },
        },
        data: {
          usedCount: existingUsage.usedCount + 1,
          usedAt: new Date(),
          status: 'USED',
        },
      });

      // クーポンの総使用回数を増やす
      await prisma.coupon.update({
        where: { id: couponId },
        data: {
          totalUsedCount: {
            increment: 1,
          },
        },
      });

      return NextResponse.json({
        success: true,
        message: 'クーポンを使用しました',
        usage: updated,
      });
    } else {
      // 新規使用
      const newUsage = await prisma.couponUsed.create({
        data: {
          userId,
          couponId,
          usedCount: 1,
          usedAt: new Date(),
          status: 'USED',
        },
      });

      // クーポンの総使用回数を増やす
      await prisma.coupon.update({
        where: { id: couponId },
        data: {
          totalUsedCount: {
            increment: 1,
          },
        },
      });

      return NextResponse.json({
        success: true,
        message: 'クーポンを使用しました',
        usage: newUsage,
      });
    }
  } catch (error) {
    console.error('Use coupon error:', error);
    return NextResponse.json(
      { error: 'クーポンの使用に失敗しました' },
      { status: 500 }
    );
  }
}
