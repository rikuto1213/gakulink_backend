import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { PrismaNeon } from '@prisma/adapter-neon';

const connectionString = process.env.DATABASE_URL || '';

if (!connectionString) {
  console.error('DATABASE_URL is not set.');
  process.exit(1);
}

const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

type ImportRow = {
  chain: string;
  discount: string | null;
  description: string | null;
  requirements: string | null;
  category: string | null;
  url: string | null;
  logoUrl: string | null;
};

function parseArgs(args: string[]) {
  const csvPath = args.find((arg) => !arg.startsWith('--'));
  const replace = args.includes('--replace');
  return { csvPath, replace };
}

function parseCsv(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    const next = content[i + 1];

    if (ch === '"') {
      if (inQuotes && next === '"') {
        field += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (ch === ',' && !inQuotes) {
      row.push(field);
      field = '';
      continue;
    }

    if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && next === '\n') {
        i++;
      }
      row.push(field);
      const hasAnyValue = row.some((v) => v.trim().length > 0);
      if (hasAnyValue) {
        rows.push(row);
      }
      row = [];
      field = '';
      continue;
    }

    field += ch;
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    const hasAnyValue = row.some((v) => v.trim().length > 0);
    if (hasAnyValue) {
      rows.push(row);
    }
  }

  return rows;
}

function normalizeHeader(value: string) {
  return value.trim().toLowerCase();
}

function normalizeCell(value: string | undefined) {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed;
}

function readByHeader(
  row: string[],
  headerMap: Map<string, number>,
  candidates: string[]
): string | null {
  for (const key of candidates) {
    const idx = headerMap.get(key);
    if (idx === undefined) continue;
    return normalizeCell(row[idx]);
  }
  return null;
}

async function main() {
  const { csvPath, replace } = parseArgs(process.argv.slice(2));

  if (!csvPath) {
    console.error('Usage: npm run import:student-discounts -- <csv-path> [--replace]');
    process.exit(1);
  }

  const resolvedPath = path.resolve(process.cwd(), csvPath);
  if (!fs.existsSync(resolvedPath)) {
    console.error(`CSV file not found: ${resolvedPath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(resolvedPath, 'utf8').replace(/^\uFEFF/, '');
  const rows = parseCsv(raw);

  if (rows.length < 2) {
    console.error('CSV must include a header row and at least one data row.');
    process.exit(1);
  }

  const header = rows[0].map(normalizeHeader);
  const headerMap = new Map<string, number>();
  header.forEach((h, idx) => headerMap.set(h, idx));

  const chainCandidates = ['chain', 'チェーン', 'チェーン名', '店舗名', '店名'];
  const discountCandidates = ['discount', '割引', '学割', '学割内容'];
  const descriptionCandidates = ['description', '説明', '詳細'];
  const requirementsCandidates = ['requirements', '条件', '利用条件'];
  const categoryCandidates = ['category', 'カテゴリ', 'カテゴリー'];
  const urlCandidates = ['url', 'リンク', '公式url', '公式サイト'];
  const logoUrlCandidates = ['logourl', 'logo_url', 'ロゴurl', 'ロゴ'];

  const records: ImportRow[] = [];
  let skippedRows = 0;

  for (let i = 1; i < rows.length; i++) {
    const csvRow = rows[i];

    const chain = readByHeader(csvRow, headerMap, chainCandidates);
    if (!chain) {
      skippedRows++;
      continue;
    }

    records.push({
      chain,
      discount: readByHeader(csvRow, headerMap, discountCandidates),
      description: readByHeader(csvRow, headerMap, descriptionCandidates),
      requirements: readByHeader(csvRow, headerMap, requirementsCandidates),
      category: readByHeader(csvRow, headerMap, categoryCandidates),
      url: readByHeader(csvRow, headerMap, urlCandidates),
      logoUrl: readByHeader(csvRow, headerMap, logoUrlCandidates),
    });
  }

  if (records.length === 0) {
    console.error('No valid rows found. Ensure CSV has a chain column value.');
    process.exit(1);
  }

  if (replace) {
    await prisma.studentDiscount.deleteMany();
  }

  const inserted = await prisma.studentDiscount.createMany({ data: records });

  console.log(`Imported: ${inserted.count} rows`);
  if (skippedRows > 0) {
    console.log(`Skipped (missing chain): ${skippedRows} rows`);
  }
}

main()
  .catch((error) => {
    console.error('Import failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
