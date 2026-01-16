// app/api/coupons/[id]/use/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCouponAvailabilityNow } from '@/lib/couponAvailability';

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
      include: {
        weeklyRules: true,
        store: {
          select: {
            id: true,
            couponStartTime: true,
            couponEndTime: true,
          },
        },
      },
    });

    if (!coupon) {
      return NextResponse.json(
        { error: 'クーポンが見つかりません' },
        { status: 404 }
      );
    }

    const isUnlimitedPerUser = coupon.maxUsesPerUser === -1;

    // 店舗が紐づいていないクーポンは時間判定できないため、ここでは許可（必要なら後で要件化）
    if (coupon.storeId && coupon.store) {
      const storeWeeklyRules = await prisma.couponWeeklyRule.findMany({
        where: {
          storeId: coupon.storeId,
          couponId: null,
        },
        select: {
          weekday: true,
          startTime: true,
          endTime: true,
        },
      });

      const specialDates = await prisma.couponSpecialDate.findMany({
        where: { storeId: coupon.storeId },
        select: {
          date: true,
          startTime: true,
          endTime: true,
        },
      });

      const availability = getCouponAvailabilityNow({
        storeDefaultStartTime: coupon.store.couponStartTime ?? null,
        storeDefaultEndTime: coupon.store.couponEndTime ?? null,
        couponWeeklyRules: coupon.weeklyRules.map((r) => ({
          weekday: r.weekday,
          startTime: r.startTime ?? null,
          endTime: r.endTime ?? null,
        })),
        storeWeeklyRules: storeWeeklyRules.map((r) => ({
          weekday: r.weekday,
          startTime: r.startTime ?? null,
          endTime: r.endTime ?? null,
        })),
        specialDates: specialDates.map((d) => ({
          date: d.date,
          startTime: d.startTime ?? null,
          endTime: d.endTime ?? null,
        })),
      });

      if (!availability.isAvailable) {
        return NextResponse.json(
          { error: availability.reason || '現在はクーポンを利用できません' },
          { status: 400 }
        );
      }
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
      if (!isUnlimitedPerUser && existingUsage.usedCount >= coupon.maxUsesPerUser) {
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
        remainingUses: isUnlimitedPerUser ? null : Math.max(0, coupon.maxUsesPerUser - updated.usedCount),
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
        remainingUses: isUnlimitedPerUser ? null : Math.max(0, coupon.maxUsesPerUser - newUsage.usedCount),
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
