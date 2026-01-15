// app/api/admin/stores/[id]/jobs/[jobId]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// PUT: 求人更新
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; jobId: string }> }
) {
  try {
    const { id, jobId } = await params;
    const storeId = id;
    const jobIdNum = parseInt(jobId, 10);

    if (isNaN(jobIdNum)) {
      return NextResponse.json(
        { error: '無効な求人IDです' },
        { status: 400 }
      );
    }

    // 求人存在確認
    const existingJob = await prisma.jobPosting.findFirst({
      where: {
        id: jobIdNum,
        storeId,
      },
    });

    if (!existingJob) {
      return NextResponse.json(
        { error: '求人が見つかりません' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      title,
      description,
      location,
      phone,
      headcount,
      hourlyWage,
      workContent,
      notes,
      tags,
    } = body;

    const updatedJob = await prisma.jobPosting.update({
      where: { id: jobIdNum },
      data: {
        ...(title && { title }),
        ...(location !== undefined && { location }),
        ...(phone !== undefined && { phone }),
        ...(headcount !== undefined && { headcount: Number(headcount) }),
        ...(hourlyWage !== undefined && { hourlyWage }),
        ...(workContent !== undefined && { workContent }),
        ...(notes !== undefined && { notes }),
        ...(description !== undefined && { description }),
        ...(tags !== undefined && { tags: Array.isArray(tags) ? tags : [] }),
      },
    });

    return NextResponse.json({
      message: '求人を更新しました',
      job: updatedJob,
    });
  } catch (error) {
    console.error('Job update error:', error);
    return NextResponse.json(
      { error: '求人の更新に失敗しました' },
      { status: 500 }
    );
  }
}

// DELETE: 求人削除
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; jobId: string }> }
) {
  try {
    const { id, jobId } = await params;
    const storeId = id;
    const jobIdNum = parseInt(jobId, 10);

    if (isNaN(jobIdNum)) {
      return NextResponse.json(
        { error: '無効な求人IDです' },
        { status: 400 }
      );
    }

    // 求人存在確認
    const existingJob = await prisma.jobPosting.findFirst({
      where: {
        id: jobIdNum,
        storeId,
      },
    });

    if (!existingJob) {
      return NextResponse.json(
        { error: '求人が見つかりません' },
        { status: 404 }
      );
    }

    await prisma.jobPosting.delete({
      where: { id: jobIdNum },
    });

    return NextResponse.json({
      message: '求人を削除しました',
    });
  } catch (error) {
    console.error('Job delete error:', error);
    return NextResponse.json(
      { error: '求人の削除に失敗しました' },
      { status: 500 }
    );
  }
}
