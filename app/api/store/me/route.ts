import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireStoreAuth } from '@/lib/auth';
import { geocodeAddress } from '@/lib/geocoding';

export async function GET(request: NextRequest) {
  try {
    const auth = requireStoreAuth(request);

    if (!auth.storeUserId) {
      return NextResponse.json({ error: '店舗ユーザーIDが不正です' }, { status: 401 });
    }

    const storeUser = await prisma.storeUser.findUnique({
      where: { id: auth.storeUserId },
      select: {
        id: true,
        email: true,
        name: true,
        storeId: true,
        createdAt: true,
        store: true,
      },
    });

    if (!storeUser) {
      return NextResponse.json({ error: '店舗ユーザーが見つかりません' }, { status: 404 });
    }

    return NextResponse.json({ storeUser, store: storeUser.store });
  } catch (error) {
    const message = error instanceof Error ? error.message : '取得に失敗しました';
    if (message.includes('認証')) {
      return NextResponse.json({ error: message }, { status: 401 });
    }
    console.error('Store me fetch error:', error);
    return NextResponse.json({ error: '店舗情報の取得に失敗しました' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = requireStoreAuth(request);

    if (!auth.storeUserId) {
      return NextResponse.json({ error: '店舗ユーザーIDが不正です' }, { status: 401 });
    }

    const storeUser = await prisma.storeUser.findUnique({
      where: { id: auth.storeUserId },
      select: { storeId: true },
    });

    const storeId = storeUser?.storeId;
    if (!storeId) {
      return NextResponse.json({ error: '店舗が紐づいていません' }, { status: 400 });
    }

    const body = await request.json();
    const {
      name,
      category,
      location,
      lat,
      lng,
      discount,
      image,
      couponStartTime,
      couponEndTime,
    } = body || {};

    const shouldGeocode =
      typeof location === 'string' &&
      location.trim().length > 0 &&
      lat === undefined &&
      lng === undefined;
    const coords = shouldGeocode ? await geocodeAddress(location) : null;

    // 最低限のバリデーション（空更新も許可）
    const updated = await prisma.store.update({
      where: { id: storeId },
      data: {
        name: typeof name === 'string' ? name : undefined,
        category: typeof category === 'string' ? category : undefined,
        location: typeof location === 'string' ? location : undefined,
        lat: coords ? coords.lat : typeof lat === 'number' ? lat : undefined,
        lng: coords ? coords.lng : typeof lng === 'number' ? lng : undefined,
        discount: typeof discount === 'string' ? discount : undefined,
        image: typeof image === 'string' ? image : undefined,
        couponStartTime: typeof couponStartTime === 'string' ? couponStartTime : undefined,
        couponEndTime: typeof couponEndTime === 'string' ? couponEndTime : undefined,
      },
    });

    return NextResponse.json({ store: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : '更新に失敗しました';
    if (message.includes('認証')) {
      return NextResponse.json({ error: message }, { status: 401 });
    }
    console.error('Store me update error:', error);
    return NextResponse.json({ error: '店舗情報の更新に失敗しました' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = requireStoreAuth(request);

    if (!auth.storeUserId) {
      return NextResponse.json({ error: '店舗ユーザーIDが不正です' }, { status: 401 });
    }

    const storeUser = await prisma.storeUser.findUnique({
      where: { id: auth.storeUserId },
      select: { id: true },
    });

    if (!storeUser) {
      return NextResponse.json({ error: '店舗ユーザーが見つかりません' }, { status: 404 });
    }

    await prisma.storeUser.delete({
      where: { id: auth.storeUserId },
    });

    return NextResponse.json({ message: '店舗アカウントを削除しました' });
  } catch (error) {
    const message = error instanceof Error ? error.message : '削除に失敗しました';
    if (message.includes('認証')) {
      return NextResponse.json({ error: message }, { status: 401 });
    }
    console.error('Store me delete error:', error);
    return NextResponse.json({ error: '店舗アカウントの削除に失敗しました' }, { status: 500 });
  }
}
