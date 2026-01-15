// app/api/admin/stores/[id]/coupons/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET: クーポン一覧取得
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const storeId = id;

    const coupons = await prisma.coupon.findMany({
      where: { storeId },
      include: {
        CouponWeeklyRule: true,
        CouponSpecialDate: true,
        CouponUsed: {
          select: {
            usedCount: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const formattedCoupons = coupons.map((coupon) => ({
      id: coupon.id,
      title: coupon.title,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      targetType: coupon.targetType,
      targetDetails: coupon.targetDetails,
      requiresStudentId: coupon.requiresStudentId,
      maxUsesPerUser: coupon.maxUsesPerUser,
      expiresAt: coupon.expiresAt?.toISOString(),
      isActive: coupon.isActive,
      status: getStatus(coupon),
      usageCount: coupon.CouponUsed.reduce((sum, usage) => sum + (usage.usedCount || 0), 0),
      weeklyRules: coupon.CouponWeeklyRule,
      specialDates: coupon.CouponSpecialDate,
      createdAt: coupon.createdAt.toISOString(),
    }));

    return NextResponse.json(formattedCoupons);
  } catch (error) {
    console.error('Coupons fetch error:', error);
    return NextResponse.json(
      { error: 'クーポンの取得に失敗しました' },
      { status: 500 }
    );
  }
}

// POST: クーポン作成
export async function POST(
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
      weeklyRules,
      specialDates,
    } = body;

    // バリデーション
    if (!title || !discountValue) {
      return NextResponse.json(
        { error: 'タイトルと割引内容は必須です' },
        { status: 400 }
      );
    }

    // クーポン作成
    const coupon = await prisma.coupon.create({
      data: {
        storeId,
        title,
        description: description || '',
        discountType: discountType || 'percentage',
        discountValue,
        targetType: targetType || 'all',
        targetDetails: targetDetails || '',
        requiresStudentId: requiresStudentId || false,
        maxUsesPerUser: maxUsesPerUser || 1,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isActive: isActive !== undefined ? isActive : true,
      },
    });

    // 週ルール追加
    if (weeklyRules && Array.isArray(weeklyRules)) {
      await prisma.couponWeeklyRule.createMany({
        data: weeklyRules.map((rule: any) => ({
          couponId: coupon.id,
          dayOfWeek: rule.dayOfWeek,
          startTime: rule.startTime,
          endTime: rule.endTime,
        })),
      });
    }

    // 特別日追加
    if (specialDates && Array.isArray(specialDates)) {
      await prisma.couponSpecialDate.createMany({
        data: specialDates.map((date: any) => ({
          couponId: coupon.id,
          date: new Date(date.date),
          isAvailable: date.isAvailable,
          reason: date.reason || '',
        })),
      });
    }

    return NextResponse.json(
      {
        message: 'クーポンを作成しました',
        coupon: {
          id: coupon.id,
          title: coupon.title,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Coupon create error:', error);
    return NextResponse.json(
      { error: 'クーポンの作成に失敗しました' },
      { status: 500 }
    );
  }
}

// ステータス判定
function getStatus(coupon: any): 'active' | 'inactive' | 'expired' {
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return 'expired';
  }
  return coupon.isActive ? 'active' : 'inactive';
}
