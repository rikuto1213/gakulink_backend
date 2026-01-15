// app/api/admin/stores/[id]/ads/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET: 広告一覧
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const storeId = id;

    const ads = await prisma.storeAdvertisement.findMany({
      where: { storeId },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(ads);
  } catch (error) {
    console.error('Ads fetch error:', error);
    return NextResponse.json(
      { error: '広告の取得に失敗しました' },
      { status: 500 }
    );
  }
}

// POST: 広告作成
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const storeId = id;

    // 店舗存在確認
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      return NextResponse.json(
        { error: '店舗が見つかりません' },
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

    // バリデーション
    if (!title || !description) {
      return NextResponse.json(
        { error: 'タイトルと説明は必須です' },
        { status: 400 }
      );
    }

    const ad = await prisma.storeAdvertisement.create({
      data: {
        storeId,
        title,
        description,
        imageUrl: imageUrl || '',
        targetUrl: targetUrl || '',
        startDate: startDate ? new Date(startDate) : new Date(),
        endDate: endDate ? new Date(endDate) : null,
        isActive: isActive !== undefined ? isActive : true,
      },
    });

    return NextResponse.json(
      {
        message: '広告を作成しました',
        ad,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Ad create error:', error);
    return NextResponse.json(
      { error: '広告の作成に失敗しました' },
      { status: 500 }
    );
  }
}
