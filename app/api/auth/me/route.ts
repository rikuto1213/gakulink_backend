import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const payload = verifyToken(req);

    if (!payload) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 });
    }

    if (payload.type !== 'user' || !payload.userId) {
      return NextResponse.json({ error: 'ユーザー認証が必要です' }, { status: 403 });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        email: true,
        gender: true,
        birthDate: true,
        university: true,
        faculty: true,
        grade: true,
        city: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'ユーザーが見つかりません' }, { status: 404 });
    }

    return NextResponse.json({ user }, { status: 200 });
  } catch (error) {
    console.error('GET /api/auth/me error:', error);
    return NextResponse.json({ error: 'ユーザー情報の取得に失敗しました' }, { status: 500 });
  }
}
