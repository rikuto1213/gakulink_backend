// app/api/stores/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// 距離計算関数（Haversine formula）
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // 地球の半径 (km)
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('q');
    const category = searchParams.get('category');
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    const radius = searchParams.get('radius');

    // 検索条件を構築
    const where: any = {};

    if (query) {
      where.OR = [
        { name: { contains: query, mode: 'insensitive' } },
        { category: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (category && category !== 'すべて') {
      where.category = category;
    }

    // 店舗取得
    const stores = await prisma.store.findMany({
      where,
      include: {
        coupons: {
          where: {
            validUntil: {
              gte: new Date(),
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // 距離計算とクーポン数追加
    const storesWithDistance = stores.map((store: any) => {
      let distance = undefined;

      if (lat && lng && store.lat && store.lng) {
        distance = calculateDistance(
          parseFloat(lat),
          parseFloat(lng),
          store.lat,
          store.lng
        );
      }

      return {
        ...store,
        distance,
        activeCoupons: store.coupons.length,
        hasStudentDiscount: store.coupons.some((c: any) => c.title.includes('学割')),
      };
    });

    // 距離でフィルタ
    let filteredStores = storesWithDistance;
    if (radius && lat && lng) {
      filteredStores = storesWithDistance.filter(
        (s: any) => s.distance !== undefined && s.distance <= parseFloat(radius)
      );
    }

    // 距離でソート
    if (lat && lng) {
      filteredStores.sort((a: any, b: any) => {
        if (a.distance === undefined) return 1;
        if (b.distance === undefined) return -1;
        return a.distance - b.distance;
      });
    }

    return NextResponse.json({
      stores: filteredStores,
      total: filteredStores.length,
    });
  } catch (error) {
    console.error('Get stores error:', error);
    return NextResponse.json(
      { error: '店舗の取得に失敗しました' },
      { status: 500 }
    );
  }
}