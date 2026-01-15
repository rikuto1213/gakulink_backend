// app/api/admin/stores/[id]/coupons/[couponId]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET: クーポン詳細取得（編集画面用）
export async function GET(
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

    const coupon = await prisma.coupon.findFirst({
      where: {
        id: couponIdNum,
        storeId,
      },
      include: {
        weeklyRules: true,
      },
    });

    if (!coupon) {
      return NextResponse.json(
        { error: 'クーポンが見つかりません' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, coupon });
  } catch (error) {
    console.error('Coupon get error:', error);
    return NextResponse.json(
      { error: 'クーポンの取得に失敗しました' },
      { status: 500 }
    );
  }
}

// PUT: クーポン更新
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

    const body = await request.json();
    const {
      title,
      description,
      maxUsesPerUser,
      maxUsesTotal,
      validUntil,
      expiresAt,
      weeklyRules,
    } = body;

    const validUntilInput = validUntil !== undefined ? validUntil : expiresAt;
    if (validUntilInput) {
      const parsed = new Date(validUntilInput);
      if (isNaN(parsed.getTime())) {
        return NextResponse.json(
          { error: '有効期限の日付形式が不正です' },
          { status: 400 }
        );
      }
    }

    const updatedCoupon = await prisma.$transaction(async (tx) => {
      const updated = await tx.coupon.update({
        where: { id: couponIdNum },
        data: {
          ...(title && { title }),
          ...(description !== undefined && { description }),
          ...(maxUsesPerUser !== undefined && { maxUsesPerUser }),
          ...(maxUsesTotal !== undefined && { maxUsesTotal }),
          ...(validUntilInput !== undefined && {
            validUntil: validUntilInput ? new Date(validUntilInput) : null,
          }),
        },
      });

      // 週ルールは「差し替え」運用（編集画面から空配列を送ると全削除になる）
      if (weeklyRules !== undefined) {
        await tx.couponWeeklyRule.deleteMany({
          where: { couponId: couponIdNum },
        });

        if (Array.isArray(weeklyRules) && weeklyRules.length > 0) {
          await tx.couponWeeklyRule.createMany({
            data: weeklyRules.map((rule: any) => ({
              couponId: couponIdNum,
              weekday: rule.weekday ?? rule.dayOfWeek,
              startTime: rule.startTime ?? null,
              endTime: rule.endTime ?? null,
            })),
          });
        }
      }

      return updated;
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

    // 関連データを削除
    await prisma.couponUsed.deleteMany({
      where: { couponId: couponIdNum },
    });

    await prisma.couponWeeklyRule.deleteMany({
      where: { couponId: couponIdNum },
    });

    // クーポン削除
    await prisma.coupon.delete({
      where: { id: couponIdNum },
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
