// app/api/advertisements/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/advertisements
 * 店舗広告一覧を取得（Storeリレーションを含む）
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const storeId = searchParams.get('storeId');
    const isActive = searchParams.get('isActive');

    // フィルター条件を構築
    const where: any = {};
    
    if (storeId) {
      where.storeId = storeId;
    }
    
    if (isActive !== null) {
      where.isActive = isActive === 'true';
    }

    // 広告情報を取得（store情報を含む）
    const advertisements = await prisma.storeAdvertisement.findMany({
      where,
      include: {
        store: {
          select: {
            id: true,
            name: true,
            category: true,
            location: true,
            image: true,
            lat: true,
            lng: true,
            distance: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      advertisements,
      total: advertisements.length,
    });
  } catch (error) {
    console.error('Get advertisements error:', error);
    return NextResponse.json(
      { error: '広告情報の取得に失敗しました' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/advertisements
 * 新しい広告を作成
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { storeId, title, description, imageUrl, isActive } = body;

    // バリデーション
    if (!storeId || !title || !imageUrl) {
      return NextResponse.json(
        { error: '店舗ID、タイトル、画像URLは必須です' },
        { status: 400 }
      );
    }

    // 店舗の存在確認
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      return NextResponse.json(
        { error: '店舗が見つかりません' },
        { status: 404 }
      );
    }

    // 広告を作成
    const advertisement = await prisma.storeAdvertisement.create({
      data: {
        storeId,
        title,
        description: description || null,
        imageUrl,
        isActive: isActive ?? true,
      },
      include: {
        store: {
          select: {
            id: true,
            name: true,
            category: true,
            location: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: '広告を作成しました',
      advertisement,
    });
  } catch (error) {
    console.error('Create advertisement error:', error);
    return NextResponse.json(
      { error: '広告の作成に失敗しました' },
      { status: 500 }
    );
  }
}
