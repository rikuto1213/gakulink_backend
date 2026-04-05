// app/api/discounts/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/discounts
 * 学割情報一覧を取得（/api/student-discountsのエイリアス）
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const category = searchParams.get('category');
    const chain = searchParams.get('chain');
    const search = searchParams.get('search');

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

    if (search) {
      where.OR = [
        { chain: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    // 学割情報を取得
    const discounts = await prisma.studentDiscount2.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      success: true,
      discounts,
      total: discounts.length,
    });
  } catch (error) {
    console.error('Get discounts error:', error);
    return NextResponse.json(
      { error: '学割情報の取得に失敗しました' },
      { status: 500 }
    );
  }
}
