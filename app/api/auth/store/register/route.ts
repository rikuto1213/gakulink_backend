// app/api/auth/store/register/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Prisma } from '@prisma/client';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      email,
      password,
      name,
      storeName,
      category,
      location,
      lat,
      lng,
      discount,
      couponStartTime,
      couponEndTime,
    } = body;

    // バリデーション
    if (!email || !password || !storeName || !category || !location) {
      return NextResponse.json(
        { error: '必須項目を入力してください' },
        { status: 400 }
      );
    }

    // 既存店舗ユーザーチェック
    const existingStoreUser = await prisma.storeUser.findUnique({
      where: { email },
    });

    if (existingStoreUser) {
      return NextResponse.json(
        { error: 'このメールアドレスは既に登録されています' },
        { status: 400 }
      );
    }

    // パスワードハッシュ化
    const passwordHash = await bcrypt.hash(password, 10);

    // トランザクションで店舗とユーザーを作成
    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      // 店舗作成
      const store = await tx.store.create({
        data: {
          name: storeName,
          category,
          location,
          lat: lat || null,
          lng: lng || null,
          discount: discount || null,
          couponStartTime: couponStartTime || null,
          couponEndTime: couponEndTime || null,
        },
      });

      // 店舗ユーザー作成
      const storeUser = await tx.storeUser.create({
        data: {
          email,
          passwordHash,
          name: name || null,
          storeId: store.id,
        },
        select: {
          id: true,
          email: true,
          name: true,
          isEmailVerified: true,
          storeId: true,
          createdAt: true,
        },
      });

      return { store, storeUser };
    });

    // JWTトークン生成
    const token = jwt.sign(
      { storeUserId: result.storeUser.id, email: result.storeUser.email, type: 'store' },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return NextResponse.json({
      storeUser: result.storeUser,
      store: result.store,
      token,
    });
  } catch (error) {
    console.error('Store registration error:', error);
    return NextResponse.json(
      { error: '登録に失敗しました' },
      { status: 500 }
    );
  }
}