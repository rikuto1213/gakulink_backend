// app/api/admin/stores/[id]/store-ad/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { put } from '@vercel/blob';
import { prisma } from '@/lib/prisma';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const storeId = id;

    const store = await prisma.store.findUnique({ where: { id: storeId } });
    if (!store) {
      return NextResponse.json({ error: '店舗が見つかりません' }, { status: 404 });
    }

    const token = process.env.BLOB_READ_WRITE_TOKEN || process.env.GAKULINK_READ_WRITE_TOKEN;
    if (!token) {
      return NextResponse.json(
        { error: 'BLOB_READ_WRITE_TOKEN または GAKULINK_READ_WRITE_TOKEN が設定されていません' },
        { status: 500 }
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
    const description = typeof descriptionRaw === 'string' ? descriptionRaw.trim() : '';

    if (!title) {
      return NextResponse.json({ error: 'タイトルは必須です' }, { status: 400 });
    }

    if (!(image instanceof File)) {
      return NextResponse.json({ error: '画像は必須です' }, { status: 400 });
    }

    if (image.size > MAX_IMAGE_SIZE_BYTES) {
      return NextResponse.json({ error: '画像サイズが大きすぎます（最大5MB）' }, { status: 413 });
    }

    const safeName = (image.name || 'image').replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `uploads/ads/${storeId}/${Date.now()}-${safeName}`;

    const blob = await put(key, image, {
      access: 'public',
      token,
      addRandomSuffix: false,
    });

    const isActive =
      typeof isActiveRaw === 'string' ? isActiveRaw === 'true' : true;

    const ad = await prisma.storeAdvertisement.create({
      data: {
        storeId,
        title,
        description: description || null,
        imageUrl: blob.url,
        isActive,
      },
    });

    return NextResponse.json(
      { message: '広告を作成しました', ad },
      { status: 201 }
    );
  } catch (error) {
    console.error('Store ad create error:', error);
    return NextResponse.json({ error: '広告の作成に失敗しました' }, { status: 500 });
  }
}
