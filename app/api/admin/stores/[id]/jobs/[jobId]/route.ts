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

    // 求人存在確認
    const existingJob = await prisma.jobPosting.findFirst({
      where: {
        id: jobId,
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
      requirements,
      salary,
      workingHours,
      contactEmail,
      isActive,
    } = body;

    const updatedJob = await prisma.jobPosting.update({
      where: { id: jobId },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(requirements !== undefined && { requirements }),
        ...(salary !== undefined && { salary }),
        ...(workingHours !== undefined && { workingHours }),
        ...(contactEmail && { contactEmail }),
        ...(isActive !== undefined && { isActive }),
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

    // 求人存在確認
    const existingJob = await prisma.jobPosting.findFirst({
      where: {
        id: jobId,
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
      where: { id: jobId },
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
