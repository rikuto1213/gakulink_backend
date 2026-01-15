// app/api/users/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireUserAuth } from '@/lib/auth';

// DELETE: ユーザーアカウント削除（本人のみ）
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = requireUserAuth(request);
    const { id } = await params;

    // トークンの userId と削除対象が一致すること
    if (!auth.userId || auth.userId !== id) {
      return NextResponse.json({ error: '権限がありません' }, { status: 403 });
    }

    const userId = id;

    // 先に関連データを削除しないとFK制約で落ちる
    await prisma.$transaction([
      prisma.favorite.deleteMany({ where: { userId } }),
      prisma.couponUsed.deleteMany({ where: { userId } }),
      prisma.emailVerification.deleteMany({ where: { userId } }),
      prisma.user.delete({ where: { id: userId } }),
    ]);

    return NextResponse.json({
      success: true,
      message: 'アカウントを削除しました',
    });
  } catch (error: any) {
    // requireUserAuth が throw するケース
    if (typeof error?.message === 'string' && error.message.includes('認証')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    console.error('Delete user error:', error);
    return NextResponse.json({ error: 'アカウント削除に失敗しました' }, { status: 500 });
  }
}
