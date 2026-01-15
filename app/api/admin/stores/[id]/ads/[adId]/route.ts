// app/api/admin/stores/[id]/ads/[adId]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// PUT: 広告更新
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; adId: string }> }
) {
  try {
    const { id, adId } = await params;
    const storeId = id;
    const adIdNum = parseInt(adId, 10);

    if (isNaN(adIdNum)) {
      return NextResponse.json(
        { error: '無効な広告IDです' },
        { status: 400 }
      );
    }

    // 広告存在確認
    const existingAd = await prisma.storeAdvertisement.findFirst({
      where: {
        id: adIdNum,
        storeId,
      },
    });

    if (!existingAd) {
      return NextResponse.json(
        { error: '広告が見つかりません' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      title,
      description,
      imageUrl,
      targetUrl,
      startDate,
      endDate,
      isActive,
    } = body;

    const updatedAd = await prisma.storeAdvertisement.update({
      where: { id: adIdNum },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(targetUrl !== undefined && { targetUrl }),
        ...(startDate && { startDate: new Date(startDate) }),
        ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    return NextResponse.json({
      message: '広告を更新しました',
      ad: updatedAd,
    });
  } catch (error) {
    console.error('Ad update error:', error);
    return NextResponse.json(
      { error: '広告の更新に失敗しました' },
      { status: 500 }
    );
  }
}

// DELETE: 広告削除
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; adId: string }> }
) {
  try {
    const { id, adId } = await params;
    const storeId = id;
    const adIdNum = parseInt(adId, 10);

    if (isNaN(adIdNum)) {
      return NextResponse.json(
        { error: '無効な広告IDです' },
        { status: 400 }
      );
    }

    // 広告存在確認
    const existingAd = await prisma.storeAdvertisement.findFirst({
      where: {
        id: adIdNum,
        storeId,
      },
    });

    if (!existingAd) {
      return NextResponse.json(
        { error: '広告が見つかりません' },
        { status: 404 }
      );
    }

    await prisma.storeAdvertisement.delete({
      where: { id: adIdNum },
    });

    return NextResponse.json({
      message: '広告を削除しました',
    });
  } catch (error) {
    console.error('Ad delete error:', error);
    return NextResponse.json(
      { error: '広告の削除に失敗しました' },
      { status: 500 }
    );
  }
}
