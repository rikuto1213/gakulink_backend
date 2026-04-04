// app/api/student-discounts/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/student-discounts
 * 学割情報一覧を取得
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const chain = searchParams.get('chain');

    // フィルター条件を構築
    const where: any = {};
    
    if (category) {
      where.category = category;
    }
    
    if (chain) {
      where.chain = {
        contains: chain,
        mode: 'insensitive',
      };
    }

    // 学割情報を取得
    const discounts = await prisma.studentDiscount2.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      discounts,
      total: discounts.length,
    });
  } catch (error) {
    console.error('Get student discounts error:', error);
    return NextResponse.json(
      { error: '学割情報の取得に失敗しました' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/student-discounts
 * 学割情報を作成（管理者用）
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      chain,
      discount,
      description,
      requirements,
      category,
      url,
      logoUrl,
    } = body;

    // バリデーション
    if (!chain) {
      return NextResponse.json(
        { error: 'チェーン名は必須です' },
        { status: 400 }
      );
    }

    // 学割情報を作成
    const studentDiscount = await prisma.studentDiscount2.create({
      data: {
        chain,
        discount,
        description,
        requirements,
        category,
        url,
        logoUrl,
      },
    });

    return NextResponse.json(studentDiscount, { status: 201 });
  } catch (error) {
    console.error('Create student discount error:', error);
    return NextResponse.json(
      { error: '学割情報の作成に失敗しました' },
      { status: 500 }
    );
  }
}
