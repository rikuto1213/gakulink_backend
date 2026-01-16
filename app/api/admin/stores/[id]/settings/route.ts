// app/api/admin/stores/[id]/settings/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { geocodeAddress } from '@/lib/geocoding';

// GET: 店舗設定取得
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const storeId = id;

    const store = await prisma.store.findUnique({
      where: { id: storeId },
      include: {
        storeUser: {
          select: {
            id: true,
            email: true,
            name: true,
            isEmailVerified: true,
            emailVerifiedAt: true,
          },
        },
      },
    });

    if (!store) {
      return NextResponse.json(
        { error: '店舗が見つかりません' },
        { status: 404 }
      );
    }

    return NextResponse.json(store);
  } catch (error) {
    console.error('Settings fetch error:', error);
    return NextResponse.json(
      { error: '設定の取得に失敗しました' },
      { status: 500 }
    );
  }
}

// PUT: 店舗設定更新
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const storeId = id;

    const body = await request.json();
    const {
      name,
      category,
      location,
      discount,
      image,
      lat,
      lng,
      couponStartTime,
      couponEndTime,
    } = body;

    const shouldGeocode =
      typeof location === 'string' &&
      location.trim().length > 0 &&
      lat === undefined &&
      lng === undefined;
    const coords = shouldGeocode ? await geocodeAddress(location) : null;

    const updatedStore = await prisma.store.update({
      where: { id: storeId },
      data: {
        ...(name && { name }),
        ...(category && { category }),
        ...(location !== undefined && { location }),
        ...(discount !== undefined && { discount }),
        ...(image !== undefined && { image }),
        ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
        ...(lat !== undefined && { lat: Number(lat) }),
        ...(lng !== undefined && { lng: Number(lng) }),
        ...(couponStartTime !== undefined && { couponStartTime }),
        ...(couponEndTime !== undefined && { couponEndTime }),
      },
    });

    return NextResponse.json({
      message: '店舗設定を更新しました',
      store: updatedStore,
    });
  } catch (error) {
    console.error('Settings update error:', error);
    return NextResponse.json(
      { error: '設定の更新に失敗しました' },
      { status: 500 }
    );
  }
}
