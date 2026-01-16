// app/api/admin/stores/[id]/ads/[adId]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import path from 'path';
import { mkdir, writeFile } from 'fs/promises';

// GET: 広告詳細
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; adId: string }> }
) {
  try {
    const { id, adId } = await params;
    const storeId = id;
    const adIdNum = parseInt(adId, 10);

    if (isNaN(adIdNum)) {
      return NextResponse.json({ error: '無効な広告IDです' }, { status: 400 });
    }

    const ad = await prisma.storeAdvertisement.findFirst({
      where: {
        id: adIdNum,
        storeId,
      },
    });

    if (!ad) {
      return NextResponse.json({ error: '広告が見つかりません' }, { status: 404 });
    }

    return NextResponse.json({ ad });
  } catch (error) {
    console.error('Ad fetch error:', error);
    return NextResponse.json({ error: '広告の取得に失敗しました' }, { status: 500 });
  }
}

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

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return NextResponse.json(
        { error: 'multipart/form-data で送信してください' },
        { status: 400 }
      );
    }
    const titleRaw = form.get('title');
    const descriptionRaw = form.get('description');
    const isActiveRaw = form.get('isActive');
    const image = form.get('image');

    const title = typeof titleRaw === 'string' ? titleRaw.trim() : '';
    if (!title) {
      return NextResponse.json({ error: 'タイトルは必須です' }, { status: 400 });
    }

    const description = typeof descriptionRaw === 'string' ? descriptionRaw.trim() : undefined;
    const isActive = typeof isActiveRaw === 'string' ? isActiveRaw === 'true' : undefined;

    let nextImageUrl: string | undefined;
    if (image instanceof File) {
      const bytes = Buffer.from(await image.arrayBuffer());
      const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'ads');
      await mkdir(uploadsDir, { recursive: true });

      const safeName = (image.name || 'image').replace(/[^a-zA-Z0-9._-]/g, '_');
      const fileName = `${Date.now()}-${safeName}`;
      const filePath = path.join(uploadsDir, fileName);
      await writeFile(filePath, bytes);
      nextImageUrl = `/uploads/ads/${fileName}`;
    }

    const updatedAd = await prisma.storeAdvertisement.update({
      where: { id: adIdNum },
      data: {
        title,
        ...(description !== undefined && { description: description || null }),
        ...(nextImageUrl !== undefined && { imageUrl: nextImageUrl }),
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
