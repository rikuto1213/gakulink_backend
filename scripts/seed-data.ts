// scripts/seed-data.ts
import 'dotenv/config'; // .envを読み込み
import { PrismaClient } from '@prisma/client';
import { Pool, neonConfig } from '@neondatabase/serverless';
import { PrismaNeon } from '@prisma/adapter-neon';
import ws from 'ws';

// WebSocket for Neon serverless
neonConfig.webSocketConstructor = ws;

const connectionString = process.env.DATABASE_URL || '';

// PrismaNeonにPoolConfigオブジェクトを渡す
const adapter = new PrismaNeon({ connectionString });

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 データベースにテストデータを投入します...');

  try {
    // 1. 既存データの削除（オプション）
    console.log('既存データをクリーンアップ中...');
    await prisma.couponUsed.deleteMany();
    await prisma.favorite.deleteMany();
    await prisma.couponWeeklyRule.deleteMany();
    await prisma.coupon.deleteMany();
    await prisma.jobPosting.deleteMany();
    await prisma.studentDiscount2.deleteMany();
    await prisma.storeAdvertisement.deleteMany();
    await prisma.store.deleteMany();
    await prisma.user.deleteMany();

    // 2. ユーザー作成
    console.log('テストユーザーを作成中...');
    const users = await Promise.all([
      prisma.user.create({
        data: {
          email: 'test@example.com',
          password: '$2a$10$abcdefghijklmnopqrstuv', // bcryptハッシュ形式（例）
          gender: '男性',
          birthDate: '2000-01-01',
          university: '東京大学',
          faculty: '工学部',
          grade: '3年',
          city: '東京都',
          emailVerified: true,
        },
      }),
      prisma.user.create({
        data: {
          email: 'student1@university.ac.jp',
          password: '$2a$10$abcdefghijklmnopqrstuv',
          gender: '女性',
          birthDate: '2001-05-15',
          university: '早稲田大学',
          faculty: '商学部',
          grade: '2年',
          city: '東京都',
          emailVerified: true,
        },
      }),
      prisma.user.create({
        data: {
          email: 'student2@university.ac.jp',
          password: '$2a$10$abcdefghijklmnopqrstuv',
          gender: '男性',
          birthDate: '1999-12-20',
          university: '慶應義塾大学',
          faculty: '経済学部',
          grade: '4年',
          city: '神奈川県',
          emailVerified: true,
        },
      }),
      prisma.user.create({
        data: {
          email: 'unverified@example.com',
          password: '$2a$10$abcdefghijklmnopqrstuv',
          gender: '女性',
          birthDate: '2002-03-10',
          university: '明治大学',
          faculty: '文学部',
          grade: '1年',
          city: '東京都',
          emailVerified: false,
          verifyToken: 'test_verify_token_12345',
          verifyExpires: new Date('2026-12-31'),
        },
      }),
    ]);
    console.log(`✅ ${users.length}ユーザー作成完了`);

    // 3. 店舗作成
    console.log('テスト店舗を作成中...');
    const stores = await Promise.all([
      prisma.store.create({
        data: {
          name: 'カフェ山田',
          category: 'カフェ',
          location: '渋谷区神南1-2-3',
          lat: 35.6595,
          lng: 139.7004,
          discount: '学割10%OFF',
          image: '☕',
          distance: 0.3,
          couponStartTime: '10:00',
          couponEndTime: '22:00',
        },
      }),
      prisma.store.create({
        data: {
          name: 'ラーメン太郎',
          category: 'ラーメン',
          location: '渋谷区道玄坂2-3-4',
          lat: 35.6580,
          lng: 139.6990,
          discount: '学生証提示で餃子無料',
          image: '🍜',
          distance: 0.5,
          couponStartTime: '11:00',
          couponEndTime: '23:00',
        },
      }),
      prisma.store.create({
        data: {
          name: 'ピザハウス',
          category: 'イタリアン',
          location: '渋谷区宇田川町5-6-7',
          lat: 35.6610,
          lng: 139.7020,
          discount: null,
          image: '🍕',
          distance: 0.8,
          couponStartTime: '11:30',
          couponEndTime: '22:00',
        },
      }),
      prisma.store.create({
        data: {
          name: 'ハンバーガーキング',
          category: 'ファストフード',
          location: '渋谷区桜丘町8-9-10',
          lat: 35.6570,
          lng: 139.7000,
          discount: '学割セット500円',
          image: '🍔',
          distance: 1.2,
          couponStartTime: '08:00',
          couponEndTime: '23:00',
        },
      }),
      prisma.store.create({
        data: {
          name: '寿司処 海鮮',
          category: '和食',
          location: '渋谷区円山町11-12-13',
          lat: 35.6600,
          lng: 139.7030,
          discount: null,
          image: '🍣',
          distance: 1.5,
        },
      }),
      prisma.store.create({
        data: {
          name: '焼肉屋 炎',
          category: '焼肉',
          location: '渋谷区宮益坂14-15-16',
          lat: 35.6620,
          lng: 139.7015,
          discount: '学生限定ディナー20%OFF',
          image: '🥩',
          distance: 0.9,
          couponStartTime: '17:00',
          couponEndTime: '23:00',
        },
      }),
      prisma.store.create({
        data: {
          name: 'カレーハウス スパイス',
          category: 'カレー',
          location: '渋谷区神宮前17-18-19',
          lat: 35.6640,
          lng: 139.7050,
          discount: '学生証提示でライス大盛り無料',
          image: '🍛',
          distance: 1.1,
        },
      }),
    ]);
    console.log(`✅ ${stores.length}店舗作成完了`);

    // 4. クーポン作成
    console.log('クーポンを作成中...');
    const coupons = await Promise.all([
      prisma.coupon.create({
        data: {
          code: 1001,
          title: '学割10%OFF',
          description: '学生証提示でドリンク全品10%OFF',
          storeId: stores[0].id,
          validUntil: new Date('2026-12-31'),
          maxUsesPerUser: 3,
          maxUsesTotal: 100,
        },
      }),
      prisma.coupon.create({
        data: {
          code: 1002,
          title: '学生限定 餃子無料',
          description: 'ラーメン注文で餃子1人前無料',
          storeId: stores[1].id,
          validUntil: new Date('2026-12-31'),
          maxUsesPerUser: 1,
          maxUsesTotal: 50,
        },
      }),
      prisma.coupon.create({
        data: {
          code: 1003,
          title: '学割セット500円',
          description: 'バーガー+ポテト+ドリンクのセット',
          storeId: stores[3].id,
          validUntil: new Date('2026-12-31'),
          maxUsesPerUser: 5,
        },
      }),
      prisma.coupon.create({
        data: {
          code: 1004,
          title: 'ピザ半額クーポン',
          description: 'Mサイズピザが50%OFF（平日限定）',
          storeId: stores[2].id,
          validUntil: new Date('2026-06-30'),
          maxUsesPerUser: 2,
          maxUsesTotal: 30,
        },
      }),
      prisma.coupon.create({
        data: {
          code: 1005,
          title: '焼肉ディナー20%OFF',
          description: '17:00以降のディナータイムで使える学生限定クーポン',
          storeId: stores[5].id,
          validUntil: new Date('2026-12-31'),
          maxUsesPerUser: 1,
        },
      }),
      prisma.coupon.create({
        data: {
          code: 1006,
          title: 'ライス大盛り無料',
          description: 'カレー注文時にライス大盛り無料',
          storeId: stores[6].id,
          validUntil: new Date('2027-03-31'),
          maxUsesPerUser: 10,
        },
      }),
    ]);
    console.log(`✅ ${coupons.length}クーポン作成完了`);

    // 4.5 曜日別ルールの作成
    console.log('曜日別ルールを作成中...');
    await Promise.all([
      // カフェ山田：月〜金は9:00-18:00、土日は10:00-20:00
      prisma.couponWeeklyRule.create({
        data: {
          couponId: coupons[0].id,
          weekday: 'MON',
          startTime: '09:00',
          endTime: '18:00',
        },
      }),
      prisma.couponWeeklyRule.create({
        data: {
          couponId: coupons[0].id,
          weekday: 'TUE',
          startTime: '09:00',
          endTime: '18:00',
        },
      }),
      prisma.couponWeeklyRule.create({
        data: {
          couponId: coupons[0].id,
          weekday: 'SAT',
          startTime: '10:00',
          endTime: '20:00',
        },
      }),
      prisma.couponWeeklyRule.create({
        data: {
          couponId: coupons[0].id,
          weekday: 'SUN',
          startTime: '10:00',
          endTime: '20:00',
        },
      }),
      // ラーメン太郎：平日のみ利用可能
      prisma.couponWeeklyRule.create({
        data: {
          couponId: coupons[1].id,
          weekday: 'MON',
          startTime: '11:00',
          endTime: '22:00',
        },
      }),
      prisma.couponWeeklyRule.create({
        data: {
          couponId: coupons[1].id,
          weekday: 'WED',
          startTime: '11:00',
          endTime: '22:00',
        },
      }),
      prisma.couponWeeklyRule.create({
        data: {
          couponId: coupons[1].id,
          weekday: 'FRI',
          startTime: '11:00',
          endTime: '22:00',
        },
      }),
    ]);
    console.log('✅ 曜日別ルール作成完了');

    // 5. 学割情報作成
    console.log('学割情報を作成中...');
    const discounts = await Promise.all([
      prisma.studentDiscount2.create({
        data: {
          chain: 'マクドナルド',
          discount: '学生証提示で10%OFF',
          description: '全メニュー対象。一部店舗を除く。',
          requirements: '学生証の提示が必要',
          category: 'ファストフード',
          url: 'https://www.mcdonalds.co.jp/',
          logoUrl: 'https://via.placeholder.com/100x100?text=M',
        },
      }),
      prisma.studentDiscount2.create({
        data: {
          chain: 'スターバックス',
          discount: 'ドリンク全品50円引き',
          description: '平日15時以降限定',
          requirements: '学生証の提示が必要',
          category: 'カフェ',
          url: 'https://www.starbucks.co.jp/',
          logoUrl: 'https://via.placeholder.com/100x100?text=SB',
        },
      }),
      prisma.studentDiscount2.create({
        data: {
          chain: 'ユニクロ',
          discount: '全品5%OFF',
          description: '学生証提示で全商品が5%OFF',
          requirements: '学生証の提示が必要',
          category: 'ファッション',
          url: 'https://www.uniqlo.com/',
          logoUrl: 'https://via.placeholder.com/100x100?text=UNIQLO',
        },
      }),
      prisma.studentDiscount2.create({
        data: {
          chain: 'Amazon Prime Student',
          discount: '月額料金半額',
          description: 'Prime会員特典が学生なら半額で利用可能',
          requirements: '大学のメールアドレスでの登録',
          category: 'サービス',
          url: 'https://www.amazon.co.jp/student',
          logoUrl: 'https://via.placeholder.com/100x100?text=Prime',
        },
      }),
      prisma.studentDiscount2.create({
        data: {
          chain: '吉野家',
          discount: '定食200円引き',
          description: '平日ランチタイム限定',
          requirements: '学生証の提示が必要',
          category: 'ファストフード',
          url: 'https://www.yoshinoya.com/',
          logoUrl: 'https://via.placeholder.com/100x100?text=吉野家',
        },
      }),
    ]);
    console.log(`✅ ${discounts.length}学割情報作成完了`);

    // 6. 求人情報作成
    console.log('求人情報を作成中...');
    const jobs = await Promise.all([
      prisma.jobPosting.create({
        data: {
          storeId: stores[0].id,
          title: 'カフェスタッフ',
          location: stores[0].location,
          phone: '03-1234-5678',
          headcount: 2,
          hourlyWage: '時給1,200円',
          workContent: 'ドリンク作成、接客、レジ対応',
          notes: '未経験者歓迎！丁寧に指導します。',
          tags: ['未経験OK', '週2日〜', 'シフト自由', '学生歓迎'],
        },
      }),
      prisma.jobPosting.create({
        data: {
          storeId: stores[1].id,
          title: 'ホールスタッフ',
          location: stores[1].location,
          phone: '03-2345-6789',
          headcount: 3,
          hourlyWage: '時給1,300円〜',
          workContent: '接客、配膳、片付け',
          notes: '賄い付き！学生多数活躍中！',
          tags: ['賄いあり', '週3日〜', '深夜手当あり'],
        },
      }),
      prisma.jobPosting.create({
        data: {
          storeId: stores[2].id,
          title: 'キッチンスタッフ',
          location: stores[2].location,
          phone: '03-3456-7890',
          headcount: 2,
          hourlyWage: '時給1,400円〜',
          workContent: 'ピザ生地の準備、トッピング、焼き上げ',
          notes: 'イタリアンに興味がある方大歓迎！',
          tags: ['経験者優遇', '週3日〜', 'まかない付き'],
        },
      }),
      prisma.jobPosting.create({
        data: {
          storeId: stores[3].id,
          title: 'クルー（ホール・キッチン）',
          location: stores[3].location,
          phone: '03-4567-8901',
          headcount: 5,
          hourlyWage: '時給1,100円〜',
          workContent: 'レジ対応、調理補助、清掃',
          notes: '短時間勤務OK！学校との両立応援！',
          tags: ['未経験OK', '短時間OK', '週1日〜', '高校生OK'],
        },
      }),
      prisma.jobPosting.create({
        data: {
          storeId: stores[5].id,
          title: 'ホールスタッフ・焼肉店',
          location: stores[5].location,
          phone: '03-5678-9012',
          headcount: 4,
          hourlyWage: '時給1,500円〜',
          workContent: '接客、配膳、テーブルセッティング',
          notes: '深夜帯は時給25%UP！まかないは焼肉食べ放題！',
          tags: ['まかない充実', '深夜手当あり', '週2日〜', '土日歓迎'],
        },
      }),
      prisma.jobPosting.create({
        data: {
          storeId: stores[6].id,
          title: 'ホール・キッチン',
          location: stores[6].location,
          phone: '03-6789-0123',
          headcount: 3,
          hourlyWage: '時給1,250円',
          workContent: 'カレーの盛り付け、接客、清掃',
          notes: 'ランチタイムのみの勤務も可能！',
          tags: ['未経験OK', 'ランチのみOK', '週2日〜', 'まかない付き'],
        },
      }),
    ]);
    console.log(`✅ ${jobs.length}求人情報作成完了`);

    // 7. お気に入り作成
    console.log('お気に入りを作成中...');
    const favorites = await Promise.all([
      prisma.favorite.create({
        data: {
          userId: users[0].id,
          storeId: stores[0].id,
        },
      }),
      prisma.favorite.create({
        data: {
          userId: users[0].id,
          storeId: stores[1].id,
        },
      }),
      prisma.favorite.create({
        data: {
          userId: users[0].id,
          storeId: stores[5].id,
        },
      }),
      prisma.favorite.create({
        data: {
          userId: users[1].id,
          storeId: stores[2].id,
        },
      }),
      prisma.favorite.create({
        data: {
          userId: users[1].id,
          storeId: stores[3].id,
        },
      }),
      prisma.favorite.create({
        data: {
          userId: users[2].id,
          storeId: stores[0].id,
        },
      }),
    ]);
    console.log(`✅ ${favorites.length}お気に入り作成完了`);

    // 8. 広告作成
    console.log('広告を作成中...');
    const ads = await Promise.all([
      prisma.storeAdvertisement.create({
        data: {
          storeId: stores[0].id,
          title: '新メニュー登場！',
          description: '季節限定のフルーツスムージーが新登場',
          imageUrl: 'https://via.placeholder.com/400x200?text=Smoothie',
          isActive: true,
        },
      }),
      prisma.storeAdvertisement.create({
        data: {
          storeId: stores[1].id,
          title: '期間限定ラーメン',
          description: '濃厚味噌ラーメンが今だけ100円引き！',
          imageUrl: 'https://via.placeholder.com/400x200?text=Ramen',
          isActive: true,
        },
      }),
      prisma.storeAdvertisement.create({
        data: {
          storeId: stores[5].id,
          title: 'ハッピーアワー開催中',
          description: '17:00-19:00はドリンク半額！',
          imageUrl: 'https://via.placeholder.com/400x200?text=HappyHour',
          isActive: true,
        },
      }),
      prisma.storeAdvertisement.create({
        data: {
          storeId: stores[2].id,
          title: 'テイクアウトキャンペーン',
          description: 'ピザ2枚目が半額になるキャンペーン実施中',
          imageUrl: 'https://via.placeholder.com/400x200?text=Pizza',
          isActive: false, // 非アクティブの広告例
        },
      }),
    ]);
    console.log(`✅ ${ads.length}広告作成完了`);

    // 9. クーポン使用履歴の作成
    console.log('クーポン使用履歴を作成中...');
    const couponUsed = await Promise.all([
      prisma.couponUsed.create({
        data: {
          userId: users[0].id,
          couponId: coupons[0].id,
          status: 'USED',
          usedAt: new Date('2026-01-10T14:30:00'),
          usedCount: 1,
        },
      }),
      prisma.couponUsed.create({
        data: {
          userId: users[0].id,
          couponId: coupons[1].id,
          status: 'USED',
          usedAt: new Date('2026-01-12T18:15:00'),
          usedCount: 1,
        },
      }),
      prisma.couponUsed.create({
        data: {
          userId: users[1].id,
          couponId: coupons[2].id,
          status: 'UNUSED',
          usedCount: 0,
        },
      }),
      prisma.couponUsed.create({
        data: {
          userId: users[1].id,
          couponId: coupons[3].id,
          status: 'USED',
          usedAt: new Date('2026-01-14T12:00:00'),
          usedCount: 1,
        },
      }),
      prisma.couponUsed.create({
        data: {
          userId: users[2].id,
          couponId: coupons[0].id,
          status: 'USED',
          usedAt: new Date('2026-01-13T10:20:00'),
          usedCount: 2,
        },
      }),
    ]);
    console.log(`✅ ${couponUsed.length}クーポン使用履歴作成完了`);

    // クーポンの使用カウントを更新
    await prisma.coupon.update({
      where: { id: coupons[0].id },
      data: { totalUsedCount: 3 },
    });
    await prisma.coupon.update({
      where: { id: coupons[1].id },
      data: { totalUsedCount: 1 },
    });
    await prisma.coupon.update({
      where: { id: coupons[3].id },
      data: { totalUsedCount: 1 },
    });

    // 10. 店舗ユーザーの作成
    console.log('店舗ユーザーを作成中...');
    const storeUsers = await Promise.all([
      prisma.storeUser.create({
        data: {
          email: 'cafe.yamada@example.com',
          passwordHash: '$2a$10$abcdefghijklmnopqrstuv',
          name: 'カフェ山田 管理者',
          storeId: stores[0].id,
          isEmailVerified: true,
        },
      }),
      prisma.storeUser.create({
        data: {
          email: 'ramen.taro@example.com',
          passwordHash: '$2a$10$abcdefghijklmnopqrstuv',
          name: 'ラーメン太郎 管理者',
          storeId: stores[1].id,
          isEmailVerified: true,
        },
      }),
    ]);
    console.log(`✅ ${storeUsers.length}店舗ユーザー作成完了`);

    console.log('\n🎉 テストデータの投入が完了しました！');
    console.log('-----------------------------------');
    console.log(`ユーザー: ${users.length}人`);
    console.log(`店舗: ${stores.length}件`);
    console.log(`クーポン: ${coupons.length}件`);
    console.log(`学割情報: ${discounts.length}件`);
    console.log(`求人情報: ${jobs.length}件`);
    console.log(`お気に入り: ${favorites.length}件`);
    console.log(`広告: ${ads.length}件`);
    console.log(`クーポン使用履歴: ${couponUsed.length}件`);
    console.log(`店舗ユーザー: ${storeUsers.length}人`);
    console.log('-----------------------------------');
    console.log('\n📝 テストアカウント情報:');
    console.log('【学生ユーザー】');
    console.log('  Email: test@example.com');
    console.log('  Email: student1@university.ac.jp');
    console.log('  Email: student2@university.ac.jp');
    console.log('  Email: unverified@example.com (未認証)');
    console.log('\n【店舗ユーザー】');
    console.log('  Email: cafe.yamada@example.com');
    console.log('  Email: ramen.taro@example.com');
    console.log('\n  パスワード: 全て「password」でハッシュ化されています');
  } catch (error) {
    console.error('❌ エラーが発生しました:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
