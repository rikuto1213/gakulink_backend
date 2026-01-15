// app/api/favorites/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET: お気に入り一覧取得
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'ユーザーIDが必要です' },
        { status: 400 }
      );
    }

    const favorites = await prisma.favorite.findMany({
      where: {
        userId: userId,
      },
      include: {
        store: {
          include: {
            coupons: {
              where: {
                OR: [
                  { validUntil: null },
                  { validUntil: { gte: new Date() } },
                ],
              },
              include: {
                weeklyRules: true,
                usedByUsers: {
                  where: {
                    userId: userId,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // お気に入り店舗の情報を整形
    const formattedFavorites = favorites.map((fav) => ({
      id: fav.store.id,
      favoriteId: fav.id,
      name: fav.store.name,
      category: fav.store.category,
      image: fav.store.image,
      location: fav.store.location,
      discount: fav.store.discount,
      lat: fav.store.lat,
      lng: fav.store.lng,
      distance: fav.store.distance || 0,
      activeCoupons: fav.store.coupons.length,
      coupons: fav.store.coupons.map((coupon) => ({
        id: coupon.id,
        code: coupon.code,
        title: coupon.title,
        description: coupon.description,
        validUntil: coupon.validUntil,
        maxUsesPerUser: coupon.maxUsesPerUser,
        maxUsesTotal: coupon.maxUsesTotal,
        totalUsedCount: coupon.totalUsedCount,
        weeklyRules: coupon.weeklyRules,
        usedCount: coupon.usedByUsers.length > 0 ? coupon.usedByUsers[0].usedCount : 0,
        isUsed: coupon.usedByUsers.length > 0,
        status: coupon.usedByUsers.length > 0 ? coupon.usedByUsers[0].status : 'UNUSED',
      })),
      createdAt: fav.createdAt,
    }));

    return NextResponse.json({
      success: true,
      favorites: formattedFavorites,
      total: formattedFavorites.length,
    });
  } catch (error) {
    console.error('Get favorites error:', error);
    return NextResponse.json(
      { error: 'お気に入りの取得に失敗しました' },
      { status: 500 }
    );
  }
}

// POST: お気に入り追加
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, storeId } = body;

    if (!userId || !storeId) {
      return NextResponse.json(
        { error: 'ユーザーIDと店舗IDが必要です' },
        { status: 400 }
      );
    }

    // 店舗が存在するか確認
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      return NextResponse.json(
        { error: '店舗が見つかりません' },
        { status: 404 }
      );
    }

    // 既にお気に入り登録されているか確認
    const existingFavorite = await prisma.favorite.findFirst({
      where: {
        userId: userId,
        storeId: storeId,
      },
    });

    if (existingFavorite) {
      return NextResponse.json(
        { error: '既にお気に入り登録されています' },
        { status: 400 }
      );
    }

    // お気に入り追加
    const favorite = await prisma.favorite.create({
      data: {
        userId: userId,
        storeId: storeId,
      },
      include: {
        store: {
          include: {
            coupons: {
              where: {
                OR: [
                  { validUntil: null },
                  { validUntil: { gte: new Date() } },
                ],
              },
            },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: 'お気に入りに追加しました',
      data: {
        id: favorite.store.id,
        favoriteId: favorite.id,
        name: favorite.store.name,
        category: favorite.store.category,
        activeCoupons: favorite.store.coupons.length,
      },
    });
  } catch (error) {
    console.error('Add favorite error:', error);
    return NextResponse.json(
      { error: 'お気に入りの追加に失敗しました' },
      { status: 500 }
    );
  }
}

// DELETE: お気に入り削除
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId');
    const storeId = searchParams.get('storeId');
    const favoriteId = searchParams.get('favoriteId');

    if (!userId || (!storeId && !favoriteId)) {
      return NextResponse.json(
        { error: 'ユーザーIDと店舗IDまたはお気に入りIDが必要です' },
        { status: 400 }
      );
    }

    // お気に入りを検索
    const whereCondition: any = { userId: userId };
    if (favoriteId) {
      whereCondition.id = favoriteId;
    } else if (storeId) {
      whereCondition.storeId = storeId;
    }

    const favorite = await prisma.favorite.findFirst({
      where: whereCondition,
    });

    if (!favorite) {
      return NextResponse.json(
        { error: 'お気に入りが見つかりません' },
        { status: 404 }
      );
    }

    // お気に入り削除
    await prisma.favorite.delete({
      where: {
        id: favorite.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'お気に入りから削除しました',
    });
  } catch (error) {
    console.error('Delete favorite error:', error);
    return NextResponse.json(
      { error: 'お気に入りの削除に失敗しました' },
      { status: 500 }
    );
  }
}
