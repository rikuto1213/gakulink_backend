import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import crypto from 'node:crypto';

const RESET_EXPIRES_MINUTES = 30;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const emailRaw = body?.email;
    const email = typeof emailRaw === 'string' ? emailRaw.trim().toLowerCase() : '';

    if (!email) {
      return NextResponse.json({ error: 'メールアドレスを入力してください' }, { status: 400 });
    }

    const storeUser = await prisma.storeUser.findUnique({
      where: { email },
      select: { id: true },
    });

    if (!storeUser) {
      return NextResponse.json({
        message: 'リセット手順を送信しました。メールをご確認ください。',
      });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
    const resetTokenExpiry = new Date(Date.now() + RESET_EXPIRES_MINUTES * 60 * 1000);

    await prisma.storeUser.update({
      where: { id: storeUser.id },
      data: {
        resetToken: resetTokenHash,
        resetTokenExpiry,
      },
    });

    const response: {
      message: string;
      resetToken?: string;
      expiresAt?: string;
    } = {
      message: 'リセット手順を送信しました。メールをご確認ください。',
    };

    if (process.env.NODE_ENV !== 'production') {
      response.resetToken = resetToken;
      response.expiresAt = resetTokenExpiry.toISOString();
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error('Store password reset request error:', error);
    return NextResponse.json({ error: 'パスワードリセットの受付に失敗しました' }, { status: 500 });
  }
}
