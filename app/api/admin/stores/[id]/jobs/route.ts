// app/api/admin/stores/[id]/jobs/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET: 求人一覧
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const storeId = id;

    const jobs = await prisma.jobPosting.findMany({
      where: { storeId },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(jobs);
  } catch (error) {
    console.error('Jobs fetch error:', error);
    return NextResponse.json(
      { error: '求人の取得に失敗しました' },
      { status: 500 }
    );
  }
}

// POST: 求人作成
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
      requirements,
      salary,
      workingHours,
      contactEmail,
      isActive,
    } = body;

    // バリデーション
    if (!title || !description) {
      return NextResponse.json(
        { error: 'タイトルと説明は必須です' },
        { status: 400 }
      );
    }

    const job = await prisma.jobPosting.create({
      data: {
        storeId,
        title,
        description,
        requirements: requirements || '',
        salary: salary || '',
        workingHours: workingHours || '',
        contactEmail: contactEmail || store.email,
        isActive: isActive !== undefined ? isActive : true,
      },
    });

    return NextResponse.json(
      {
        message: '求人を作成しました',
        job,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Job create error:', error);
    return NextResponse.json(
      { error: '求人の作成に失敗しました' },
      { status: 500 }
    );
  }
}
