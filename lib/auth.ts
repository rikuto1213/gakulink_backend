// lib/auth.ts
import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export interface JWTPayload {
  userId?: string;
  storeUserId?: string;
  email: string;
  type: 'user' | 'store';
  iat?: number;
  exp?: number;
}

/**
 * リクエストからJWTトークンを取得・検証
 */
export function verifyToken(request: NextRequest): JWTPayload | null {
  try {
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7); // "Bearer " を削除
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
    
    return decoded;
  } catch (error) {
    console.error('Token verification failed:', error);
    return null;
  }
}

/**
 * 認証が必要なエンドポイント用のヘルパー
 */
export function requireAuth(request: NextRequest): JWTPayload {
  const user = verifyToken(request);
  
  if (!user) {
    throw new Error('認証が必要です');
  }
  
  return user;
}

/**
 * ユーザー認証が必要なエンドポイント用
 */
export function requireUserAuth(request: NextRequest): JWTPayload {
  const user = requireAuth(request);
  
  if (user.type !== 'user') {
    throw new Error('ユーザー認証が必要です');
  }
  
  return user;
}

/**
 * 店舗認証が必要なエンドポイント用
 */
export function requireStoreAuth(request: NextRequest): JWTPayload {
  const user = requireAuth(request);
  
  if (user.type !== 'store') {
    throw new Error('店舗認証が必要です');
  }
  
  return user;
}

// next-auth 用のオプション
import { NextAuthOptions } from "next-auth";

export const authOptions: NextAuthOptions = {
  providers: [
    // 例: GoogleProvider などをここに追加
    // GoogleProvider({ clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET }),
  ],
  session: {
    strategy: "jwt",
  },
  // 必要に応じて callbacks など追加
};