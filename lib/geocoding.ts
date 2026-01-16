export type LatLng = { lat: number; lng: number };

function getServerGeocodingApiKey(): string | null {
  // サーバー専用（フロントに出さない）
  return (
    process.env.GOOGLE_MAPS_SERVER_API_KEY ||
    process.env.GOOGLE_GEOCODING_API_KEY ||
    null
  );
}

function withTimeout(ms: number) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  return { controller, timeout };
}

/**
 * Google Geocoding APIで住所を緯度経度に変換する。
 * - APIキー未設定/解決失敗の場合は null を返す。
 */
export async function geocodeAddress(address: string): Promise<LatLng | null> {
  const apiKey = getServerGeocodingApiKey();
  const normalized = typeof address === 'string' ? address.trim() : '';
  if (!apiKey || normalized.length === 0) return null;

  const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
  url.searchParams.set('address', normalized);
  url.searchParams.set('key', apiKey);
  url.searchParams.set('language', 'ja');
  url.searchParams.set('region', 'jp');

  const { controller, timeout } = withTimeout(8_000);
  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      signal: controller.signal,
      // Next.js: Geocodingは常に最新が欲しい
      cache: 'no-store',
    });

    if (!res.ok) {
      return null;
    }

    const body: any = await res.json().catch(() => null);
    if (!body || typeof body !== 'object') return null;
    if (body.status !== 'OK') return null;

    const first = Array.isArray(body.results) ? body.results[0] : null;
    const loc = first?.geometry?.location;
    const lat = typeof loc?.lat === 'number' ? loc.lat : null;
    const lng = typeof loc?.lng === 'number' ? loc.lng : null;
    if (lat === null || lng === null) return null;

    return { lat, lng };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
