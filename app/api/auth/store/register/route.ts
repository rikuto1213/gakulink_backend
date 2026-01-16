// app/api/auth/store/register/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { geocodeAddress } from '@/lib/geocoding';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export async function POST(request: NextRequest) {
  try {
    let body: any;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          error: 'リクエスト形式が不正です',
          message: 'JSON形式で送信してください（Content-Type: application/json）',
        },
        { status: 400 }
      );
    }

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
      image,
      couponStartTime,
      couponEndTime,
    } = body;

    // バリデーション
    const missingFields: string[] = [];
    if (!email) missingFields.push('email');
    if (!password) missingFields.push('password');
    if (!storeName) missingFields.push('storeName');
    if (!category) missingFields.push('category');
    if (!location) missingFields.push('location');

    if (missingFields.length > 0) {
      console.warn('Store registration validation failed', {
        missingFields,
        receivedKeys: body && typeof body === 'object' ? Object.keys(body) : null,
        hasEmail: Boolean(email),
      });
      return NextResponse.json(
        { error: '必須項目を入力してください', missingFields },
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
    const result = await prisma.$transaction(async (tx: any) => {
      const coords =
        (typeof lat === 'number' && typeof lng === 'number')
          ? { lat, lng }
          : await geocodeAddress(location);

      // 店舗作成
      const store = await tx.store.create({
        data: {
          name: storeName,
          category,
          location,
          lat: coords?.lat ?? null,
          lng: coords?.lng ?? null,
          discount: discount || null,
          image: image || null,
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