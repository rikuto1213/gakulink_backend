// app/api/auth/store/login/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    // バリデーション
    if (!email || !password) {
      return NextResponse.json(
        { error: 'メールアドレスとパスワードを入力してください' },
        { status: 400 }
      );
    }

    // 店舗ユーザー検索
    const storeUser = await prisma.storeUser.findUnique({
      where: { email },
      include: {
        store: true,
      },
    });

    if (!storeUser) {
      return NextResponse.json(
        { error: 'メールアドレスまたはパスワードが正しくありません' },
        { status: 401 }
      );
    }

    // パスワード検証
    const isPasswordValid = await bcrypt.compare(password, storeUser.passwordHash);

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'メールアドレスまたはパスワードが正しくありません' },
        { status: 401 }
      );
    }

    // パスワードを除外
    const { passwordHash: _, ...storeUserWithoutPassword } = storeUser;

    // JWTトークン生成
    const token = jwt.sign(
      { storeUserId: storeUser.id, email: storeUser.email, type: 'store' },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return NextResponse.json({
      storeUser: storeUserWithoutPassword,
      store: storeUser.store,
      token,
    });
  } catch (error) {
    console.error('Store login error:', error);
    return NextResponse.json(
      { error: 'ログインに失敗しました' },
      { status: 500 }
    );
  }
}