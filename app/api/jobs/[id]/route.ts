/**
 * DELETE /api/jobs/[id]
 * 求人を削除
 */
export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const jobId = Number(id);
    if (!jobId || isNaN(jobId)) {
      return NextResponse.json({ error: '求人IDが不正です' }, { status: 400 });
    }
    const deleted = await prisma.jobPosting.delete({
      where: { id: jobId },
    });
    return NextResponse.json({ success: true, deleted }, { status: 200 });
  } catch (error) {
    console.error('Delete job error:', error);
    return NextResponse.json({ error: '求人の削除に失敗しました' }, { status: 500 });
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * PUT /api/jobs/[id]
 * 求人を更新
 */

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const jobId = Number(id);
    if (!jobId || isNaN(jobId)) {
      return NextResponse.json({ error: '求人IDが不正です' }, { status: 400 });
    }
    const data = await request.json();
    const updated = await prisma.jobPosting.update({
      where: { id: jobId },
      data,
    });
    return NextResponse.json({ success: true, job: updated }, { status: 200 });
  } catch (error) {
    console.error('Update job error:', error);
    return NextResponse.json({ error: '求人の更新に失敗しました' }, { status: 500 });
  }
}

/**
 * GET /api/jobs/[id]
 * 求人詳細取得
 */

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const jobId = Number(id);
    if (!jobId || isNaN(jobId)) {
      return NextResponse.json({ error: '求人IDが不正です' }, { status: 400 });
    }
    const job = await prisma.jobPosting.findUnique({
      where: { id: jobId },
      include: {
        store: true,
      },
    });
    if (!job) {
      return NextResponse.json({ error: '求人が見つかりません' }, { status: 404 });
    }
    return NextResponse.json({ success: true, job }, { status: 200 });
  } catch (error) {
    console.error('Get job error:', error);
    return NextResponse.json({ error: '求人情報の取得に失敗しました' }, { status: 500 });
  }
}
