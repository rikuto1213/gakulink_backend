import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export async function GET(req: NextRequest) {
  // セッション情報取得
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  // 必要なユーザー情報のみ返す
  return NextResponse.json({
    user: {
      id: session.user.id ?? null,
      name: session.user.name,
      email: session.user.email,
      image: session.user.image,
    },
  });
}
