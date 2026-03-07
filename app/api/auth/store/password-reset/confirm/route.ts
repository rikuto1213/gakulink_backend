import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const tokenRaw = body?.token;
    const newPasswordRaw = body?.newPassword;

    const token = typeof tokenRaw === 'string' ? tokenRaw.trim() : '';
    const newPassword = typeof newPasswordRaw === 'string' ? newPasswordRaw : '';

    if (!token || !newPassword) {
      return NextResponse.json({ error: 'トークンと新しいパスワードを入力してください' }, { status: 400 });
    }

    if (newPassword.length < 8) {
      return NextResponse.json({ error: 'パスワードは8文字以上で入力してください' }, { status: 400 });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const storeUser = await prisma.storeUser.findFirst({
      where: {
        resetToken: tokenHash,
        resetTokenExpiry: {
          gt: new Date(),
        },
      },
      select: {
        id: true,
      },
    });

    if (!storeUser) {
      return NextResponse.json({ error: 'トークンが無効か期限切れです' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await prisma.storeUser.update({
      where: { id: storeUser.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpiry: null,
      },
    });

    return NextResponse.json({ message: 'パスワードを更新しました' });
  } catch (error) {
    console.error('Store password reset confirm error:', error);
    return NextResponse.json({ error: 'パスワード更新に失敗しました' }, { status: 500 });
  }
}
