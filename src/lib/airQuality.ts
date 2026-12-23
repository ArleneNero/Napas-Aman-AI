import type { CityPoint } from '../data/cities';

export interface AirQualityReading {
  pm25Current: number | null;
  pm25Avg24h: number | null;
  dataTimeIso: string | null;
  timezone: string | null;
  utcOffsetSeconds: number | null;
  isStale: boolean;
  status: 'ok' | 'empty' | 'error' | 'stale';
  errorMessage?: string;
}

interface OpenMeteoAirQualityResponse {
  latitude?: number;
  longitude?: number;
  timezone?: string;
  utc_offset_seconds?: number;
  current?: {
    time?: string;
    pm2_5?: number | null;
  };
  hourly?: {
    time?: string[];
    pm2_5?: Array<number | null>;
  };
}

interface CacheEntry {
  reading: AirQualityReading;
  expiresAt: number;
}

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const STALE_THRESHOLD_MS = 3 * 60 * 60 * 1000; // 3 hours
const OPEN_METEO_AQ_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

const cache = new Map<string, CacheEntry>();

function getCacheKey(lat: number, lng: number): string {
  return `${lat.toFixed(4)},${lng.toFixed(4)}`;
}

export function clearAirQualityCache(): void {
  cache.clear();
}

function getValidCached(lat: number, lng: number): AirQualityReading | null {
  const key = getCacheKey(lat, lng);
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.reading;
}

function setCached(lat: number, lng: number, reading: AirQualityReading): void {
  if (reading.status === 'error') return;
  const key = getCacheKey(lat, lng);
  cache.set(key, {
    reading,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

function parseDataTimestampMs(
  iso: string | null,
  utcOffsetSeconds: number | null
): number | null {
  if (!iso) return null;
  const hasExplicitOffset = /(?:Z|[+-]\d{2}:\d{2})$/i.test(iso);
  if (hasExplicitOffset) {
    const parsed = Date.parse(iso);
    return Number.isNaN(parsed) ? null : parsed;
  }
  // Open-Meteo returns local wall-clock ISO without offset when timezone=auto
  const asUtcMs = Date.parse(`${iso}Z`);
  if (Number.isNaN(asUtcMs)) return null;
  const offsetMs = (utcOffsetSeconds ?? 0) * 1000;
  return asUtcMs - offsetMs;
}

function parseReading(raw: OpenMeteoAirQualityResponse | null | undefined): AirQualityReading {
  if (!raw || typeof raw !== 'object') {
    return {
      pm25Current: null,
      pm25Avg24h: null,
      dataTimeIso: null,
      timezone: null,
      utcOffsetSeconds: null,
      isStale: false,
      status: 'empty',
    };
  }

  const rawCurrent = raw.current?.pm2_5;
  const pm25Current =
    typeof rawCurrent === 'number' && Number.isFinite(rawCurrent)
      ? rawCurrent
      : null;

  const hourlyValues = Array.isArray(raw.hourly?.pm2_5)
    ? raw.hourly.pm2_5.filter(
        (v): v is number => typeof v === 'number' && Number.isFinite(v)
      )
    : [];

  const pm25Avg24h =
    hourlyValues.length > 0
      ? Number(
          (
            hourlyValues.reduce((sum, val) => sum + val, 0) /
            hourlyValues.length
          ).toFixed(1)
        )
      : null;

  const dataTimeIso =
    typeof raw.current?.time === 'string' && raw.current.time.trim().length > 0
      ? raw.current.time
      : null;
  const timezone =
    typeof raw.timezone === 'string' && raw.timezone.trim().length > 0
      ? raw.timezone
      : null;
  const utcOffsetSeconds =
    typeof raw.utc_offset_seconds === 'number' &&
    Number.isFinite(raw.utc_offset_seconds)
      ? raw.utc_offset_seconds
      : null;

  if (pm25Current === null && pm25Avg24h === null) {
    return {
      pm25Current: null,
      pm25Avg24h: null,
      dataTimeIso,
      timezone,
      utcOffsetSeconds,
      isStale: false,
      status: 'empty',
    };
  }

  const dataTimeMs = parseDataTimestampMs(dataTimeIso, utcOffsetSeconds);
  const isStale =
    dataTimeMs !== null ? Date.now() - dataTimeMs > STALE_THRESHOLD_MS : false;

  return {
    pm25Current,
    pm25Avg24h,
    dataTimeIso,
    timezone,
    utcOffsetSeconds,
    isStale,
    status: isStale ? 'stale' : 'ok',
  };
}

function makeErrorReading(message: string): AirQualityReading {
  return {
    pm25Current: null,
    pm25Avg24h: null,
    dataTimeIso: null,
    timezone: null,
    utcOffsetSeconds: null,
    isStale: false,
    status: 'error',
    errorMessage: message,
  };
}

function buildApiUrl(lats: number[], lngs: number[]): string {
  const params = new URLSearchParams({
    latitude: lats.map((v) => v.toFixed(4)).join(','),
    longitude: lngs.map((v) => v.toFixed(4)).join(','),
    current: 'pm2_5',
    hourly: 'pm2_5',
    past_hours: '24',
    forecast_hours: '0',
    timezone: 'auto',
  });
  return `${OPEN_METEO_AQ_URL}?${params.toString()}`;
}

export async function fetchCityAirQuality(
  lat: number,
  lng: number,
  options?: { force?: boolean }
): Promise<AirQualityReading> {
  if (!options?.force) {
    const cached = getValidCached(lat, lng);
    if (cached) return cached;
  }

  try {
    const response = await fetch(buildApiUrl([lat], [lng]));
    if (!response.ok) {
      return makeErrorReading(`HTTP ${response.status}`);
    }
    const payload: OpenMeteoAirQualityResponse | OpenMeteoAirQualityResponse[] =
      await response.json();
    const item = Array.isArray(payload) ? payload[0] : payload;
    const reading = parseReading(item);
    setCached(lat, lng, reading);
    return reading;
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Gagal mengambil data kualitas udara';
    return makeErrorReading(msg);
  }
}

export async function fetchBatchAirQuality(
  cities: CityPoint[],
  options?: { force?: boolean }
): Promise<Record<string, AirQualityReading>> {
  const result: Record<string, AirQualityReading> = {};
  if (cities.length === 0) return result;

  const toFetch: CityPoint[] = [];
  for (const city of cities) {
    if (!options?.force) {
      const cached = getValidCached(city.lat, city.lng);
      if (cached) {
        result[city.id] = cached;
        continue;
      }
    }
    toFetch.push(city);
  }

  if (toFetch.length === 0) return result;

  try {
    const url = buildApiUrl(
      toFetch.map((c) => c.lat),
      toFetch.map((c) => c.lng)
    );
    const response = await fetch(url);
    if (!response.ok) {
      for (const city of toFetch) {
        result[city.id] = makeErrorReading(`HTTP ${response.status}`);
      }
      return result;
    }

    const payload: OpenMeteoAirQualityResponse | OpenMeteoAirQualityResponse[] =
      await response.json();
    const items = Array.isArray(payload) ? payload : [payload];

    toFetch.forEach((city, idx) => {
      const reading = parseReading(items[idx]);
      setCached(city.lat, city.lng, reading);
      result[city.id] = reading;
    });

    return result;
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Gagal mengambil data kualitas udara';
    for (const city of toFetch) {
      result[city.id] = makeErrorReading(msg);
    }
    return result;
  }
}

function getZoneAbbr(timezone?: string | null): string {
  if (!timezone) return '';
  if (timezone === 'Asia/Jakarta' || timezone === 'Asia/Pontianak') return 'WIB';
  if (timezone === 'Asia/Makassar') return 'WITA';
  if (timezone === 'Asia/Jayapura') return 'WIT';
  return timezone;
}

export function formatLocalDataTime(
  iso: string | null,
  timezone?: string | null
): string {
  if (!iso) return 'Waktu data belum tersedia';

  const match = iso.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/
  );
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ];

  if (match) {
    const [, year, monthStr, dayStr, hour, minute] = match;
    const monthIndex = Number(monthStr) - 1;
    const monthLabel = months[monthIndex] ?? monthStr;
    const day = Number(dayStr);
    const zone = getZoneAbbr(timezone);
    return zone
      ? `${day} ${monthLabel} ${year}, ${hour}.${minute} ${zone}`
      : `${day} ${monthLabel} ${year}, ${hour}.${minute}`;
  }

  return iso;
}
