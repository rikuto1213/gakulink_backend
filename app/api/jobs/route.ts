/**
 * DELETE /api/jobs/:jobId
 * 求人を削除
 */
export async function DELETE(request: NextRequest) {
  try {
    // URLからjobIdを取得
    const url = new URL(request.url);
    const pathParts = url.pathname.split('/');
    const jobIdStr = pathParts[pathParts.length - 1];
    const jobId = Number(jobIdStr);
    if (!jobId || isNaN(jobId)) {
      return NextResponse.json({ error: '求人IDが不正です' }, { status: 400 });
    }

    // 削除処理
    const deleted = await prisma.jobPosting.delete({
      where: { id: jobId },
    });
    return NextResponse.json({ success: true, deleted }, { status: 200 });
  } catch (error) {
    console.error('Delete job error:', error);
    return NextResponse.json({ error: '求人の削除に失敗しました' }, { status: 500 });
  }
}
// app/api/jobs/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/jobs
 * 求人一覧を取得
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get('storeId');
    const query = searchParams.get('q');
    const category = searchParams.get('category');
    const includeStore = searchParams.get('includeStore') === 'true';
    const tags = searchParams.get('tags')?.split(',');

    // フィルター条件を構築
    const where: any = {};

    if (storeId) {
      where.storeId = storeId;
    }

    if (query) {
      where.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { location: { contains: query, mode: 'insensitive' } },
        { workContent: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (tags && tags.length > 0) {
      where.tags = {
        hasSome: tags,
      };
    }

    // 求人情報を取得
    const jobs = await prisma.jobPosting.findMany({
      where,
      include: {
        store: includeStore ? {
          select: {
            id: true,
            name: true,
            category: true,
            location: true,
            image: true,
            lat: true,
            lng: true,
          },
        } : false,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // カテゴリフィルター（店舗のカテゴリ）
    let filteredJobs = jobs;
    if (category && includeStore) {
      filteredJobs = jobs.filter((job: any) => 
        job.store?.category === category
      );
    }

    return NextResponse.json({
      jobs: filteredJobs,
      total: filteredJobs.length,
    });
  } catch (error) {
    console.error('Get jobs error:', error);
    return NextResponse.json(
      { error: '求人情報の取得に失敗しました' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/jobs
 * 求人を作成（店舗ユーザー用）
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      storeId,
      title,
      location,
      phone,
      headcount,
      hourlyWage,
      workContent,
      notes,
      tags,
    } = body;

    // バリデーション
    if (!storeId || !title || !location || !phone) {
      return NextResponse.json(
        { error: '必須項目が不足しています' },
        { status: 400 }
      );
    }

    if (!headcount || headcount < 1) {
      return NextResponse.json(
        { error: '募集人数は1人以上である必要があります' },
        { status: 400 }
      );
    }

    // 店舗が存在するか確認
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      return NextResponse.json(
        { error: '店舗が見つかりません' },
        { status: 404 }
      );
    }

    // 求人を作成
    const job = await prisma.jobPosting.create({
      data: {
        storeId,
        title,
        location,
        phone,
        headcount,
        hourlyWage: hourlyWage || null,
        workContent: workContent || null,
        notes: notes || null,
        tags: tags || [],
      },
      include: {
        store: {
          select: {
            id: true,
            name: true,
            category: true,
            location: true,
            image: true,
          },
        },
      },
    });

    return NextResponse.json(job, { status: 201 });
  } catch (error) {
    console.error('Create job error:', error);
    return NextResponse.json(
      { error: '求人の作成に失敗しました' },
      { status: 500 }
    );
  }
}
