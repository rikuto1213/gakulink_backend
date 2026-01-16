// app/api/admin/stores/[id]/ads/[adId]/toggle/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// PUT: 広告のアクティブ状態をトグル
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

    let nextIsActive: boolean;
    try {
      const body = await request.json().catch(() => null);
      const requested = (body as any)?.isActive;

      if (typeof requested === 'boolean') {
        nextIsActive = requested;
      } else if (requested === undefined) {
        // 互換: body が無い/未指定なら従来通りトグル
        nextIsActive = !existingAd.isActive;
      } else {
        return NextResponse.json(
          { error: 'isActive は boolean で指定してください' },
          { status: 400 }
        );
      }
    } catch {
      // JSONパース失敗時は互換でトグル
      nextIsActive = !existingAd.isActive;
    }

    const updatedAd = await prisma.storeAdvertisement.update({
      where: { id: adIdNum },
      data: {
        isActive: nextIsActive,
      },
    });

    return NextResponse.json({
      message: updatedAd.isActive ? '広告を有効化しました' : '広告を無効化しました',
      isActive: updatedAd.isActive,
    });
  } catch (error) {
    console.error('Ad toggle error:', error);
    return NextResponse.json(
      { error: 'ステータスの変更に失敗しました' },
      { status: 500 }
    );
  }
}
