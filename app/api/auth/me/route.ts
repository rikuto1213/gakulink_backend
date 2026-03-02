import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

export async function GET(req: Request) {
  try {
    const payload = verifyToken(req as any);

    if (!payload) {
      return json({ error: '認証が必要です' }, 401);
    }

    if (payload.type !== 'user' || !payload.userId) {
      return json({ error: 'ユーザー認証が必要です' }, 403);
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
      return json({ error: 'ユーザーが見つかりません' }, 404);
    }

    return json({ user }, 200);
  } catch (error) {
    console.error('GET /api/auth/me error:', error);
    return json({ error: 'ユーザー情報の取得に失敗しました' }, 500);
  }
}
