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
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Store情報を整形
    const stores = favorites.map((fav) => ({
      id: fav.store.id,
      name: fav.store.name,
      category: fav.store.category,
      location: fav.store.location,
      image: fav.store.image,
      discount: fav.store.discount,
      lat: fav.store.lat,
      lng: fav.store.lng,
      rating: 4.5, // TODO: 実際の評価を実装
      reviewCount: 0, // TODO: レビュー数を実装
      distance: fav.store.distance ?? 0,
      activeCoupons: fav.store.coupons.length,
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
