// app/api/admin/stores/[id]/settings/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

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
        StoreUser: {
          include: {
            user: {
              select: {
                email: true,
              },
            },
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
      description,
      address,
      phoneNumber,
      email,
      websiteUrl,
      category,
      hasStudentDiscount,
      openingHours,
      imageUrl,
    } = body;

    const updatedStore = await prisma.store.update({
      where: { id: storeId },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(address && { address }),
        ...(phoneNumber && { phoneNumber }),
        ...(email && { email }),
        ...(websiteUrl !== undefined && { websiteUrl }),
        ...(category && { category }),
        ...(hasStudentDiscount !== undefined && { hasStudentDiscount }),
        ...(openingHours !== undefined && { openingHours }),
        ...(imageUrl !== undefined && { imageUrl }),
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
