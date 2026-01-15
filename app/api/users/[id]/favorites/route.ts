// app/api/users/[id]/favorites/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET: ユーザーのお気に入り店舗一覧
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = id;

    // お気に入り店舗を取得（Store情報も含む）
    const favorites = await prisma.favorite.findMany({
      where: { userId },
      include: {
        store: {
          include: {
            Coupon: {
              where: {
                isActive: true,
                OR: [
                  { expiresAt: null },
                  { expiresAt: { gte: new Date() } },
                ],
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Store情報を整形
    const stores = favorites.map((fav) => ({
      id: fav.store.id,
      name: fav.store.name,
      category: fav.store.category,
      location: fav.store.address,
      address: fav.store.address,
      hasStudentDiscount: fav.store.hasStudentDiscount,
      image: fav.store.imageUrl,
      rating: 4.5, // TODO: 実際の評価を実装
      reviewCount: 0, // TODO: レビュー数を実装
      distance: 0, // TODO: 位置情報から距離を計算
      activeCoupons: fav.store.Coupon.length,
    }));

    return NextResponse.json(stores);
  } catch (error) {
    console.error('Favorites fetch error:', error);
    return NextResponse.json(
      { error: 'お気に入りの取得に失敗しました' },
      { status: 500 }
    );
  }
}
