// app/api/coupons/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCouponAvailabilityNow } from '@/lib/couponAvailability';

// PUT: クーポン更新（主に使用履歴の更新）
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const couponId = parseInt(id);
    const body = await request.json();
    const { userId, action } = body;

    if (!userId) {
      return NextResponse.json(
        { error: 'ユーザーIDが必要です' },
        { status: 400 }
      );
    }

    // クーポンの存在確認と詳細取得
    const coupon = await prisma.coupon.findUnique({
      where: { id: couponId },
      include: {
        store: true,
        weeklyRules: true,
      },
    });

    if (!coupon) {
      return NextResponse.json(
        { error: 'クーポンが見つかりません' },
        { status: 404 }
      );
    }

    // アクションに応じた処理
    if (action === 'use') {
      // 有効期限チェック
      if (coupon.validUntil && new Date() > coupon.validUntil) {
        return NextResponse.json(
          { error: 'このクーポンは有効期限が切れています' },
          { status: 400 }
        );
      }

      // 時間帯（特定日/週次/店舗デフォルト）チェック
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

      // 既存の使用履歴を確認
      const existingUsage = await prisma.couponUsed.findUnique({
        where: {
          userId_couponId: {
            userId,
            couponId,
          },
        },
      });

      // 使用回数制限チェック
      if (existingUsage && coupon.maxUsesPerUser) {
        if (existingUsage.usedCount >= coupon.maxUsesPerUser) {
          return NextResponse.json(
            { error: 'このクーポンの使用回数上限に達しています' },
            { status: 400 }
          );
        }
      }

      // 使用履歴をupsert（追加または更新）
      const couponUsed = await prisma.couponUsed.upsert({
        where: {
          userId_couponId: {
            userId,
            couponId,
          },
        },
        update: {
          usedCount: {
            increment: 1,
          },
          usedAt: new Date(),
          status: 'USED',
        },
        create: {
          userId,
          couponId,
          usedCount: 1,
          usedAt: new Date(),
          status: 'USED',
        },
      });

      return NextResponse.json({
        success: true,
        message: 'クーポンを使用しました',
        data: {
          couponUsed,
          coupon: {
            id: coupon.id,
            code: coupon.code,
            title: coupon.title,
            description: coupon.description,
            store: coupon.store,
            usedCount: couponUsed.usedCount,
            remainingUses: coupon.maxUsesPerUser ? coupon.maxUsesPerUser - couponUsed.usedCount : null,
          },
        },
      });
    } else if (action === 'reset') {
      // 使用履歴のリセット（管理者用）
      await prisma.couponUsed.delete({
        where: {
          userId_couponId: {
            userId,
            couponId,
          },
        },
      });

      return NextResponse.json({
        success: true,
        message: 'クーポンの使用履歴をリセットしました',
      });
    } else {
      return NextResponse.json(
        { error: '無効なアクションです' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('Update coupon error:', error);
    return NextResponse.json(
      { error: 'クーポンの更新に失敗しました' },
      { status: 500 }
    );
  }
}

// GET: クーポン詳細取得
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const couponId = parseInt(id);
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId');

    const include: any = {
      store: true,
      weeklyRules: true,
    };

    if (userId) {
      include.usedByUsers = {
        where: {
          userId: userId,
        },
      };
    }

    const coupon = await prisma.coupon.findUnique({
      where: { id: couponId },
      include,
    });

    if (!coupon) {
      return NextResponse.json(
        { error: 'クーポンが見つかりません' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      coupon,
    });
  } catch (error) {
    console.error('Get coupon error:', error);
    return NextResponse.json(
      { error: 'クーポンの取得に失敗しました' },
      { status: 500 }
    );
  }
}
