import 'dotenv/config';
import { prisma } from '../lib/prisma';
import { geocodeAddress } from '../lib/geocoding';

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const stores = await prisma.store.findMany({
    where: {
      OR: [{ lat: null }, { lng: null }],
    },
    select: {
      id: true,
      name: true,
      location: true,
      lat: true,
      lng: true,
    },
  });

  console.log(`対象店舗: ${stores.length}件`);

  let updatedCount = 0;
  let skippedCount = 0;

  for (const s of stores) {
    const location = (s.location ?? '').trim();
    if (!location) {
      skippedCount++;
      continue;
    }

    const coords = await geocodeAddress(location);
    if (!coords) {
      console.log(`SKIP(geocode失敗): ${s.id} ${s.name} / ${location}`);
      skippedCount++;
      continue;
    }

    await prisma.store.update({
      where: { id: s.id },
      data: {
        lat: coords.lat,
        lng: coords.lng,
      },
    });

    updatedCount++;
    console.log(`OK: ${s.id} ${s.name} -> (${coords.lat}, ${coords.lng})`);
    await sleep(120);
  }

  console.log(`完了: 更新=${updatedCount}, スキップ=${skippedCount}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
