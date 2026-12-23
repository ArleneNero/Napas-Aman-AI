import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getCategoryInfo } from '../categories';
import {
  clearAirQualityCache,
  fetchBatchAirQuality,
  fetchCityAirQuality,
  formatLocalDataTime,
} from '../airQuality';
import { searchIndonesianLocations } from '../locationSearch';
import type { CityPoint } from '../../data/cities';

describe('getCategoryInfo', () => {
  it('returns null for null, undefined, NaN, and negative values', () => {
    expect(getCategoryInfo(null)).toBeNull();
    expect(getCategoryInfo(undefined)).toBeNull();
    expect(getCategoryInfo(Number.NaN)).toBeNull();
    expect(getCategoryInfo(-1)).toBeNull();
  });

  it('classifies all 5 PM2.5 ranges with standard AQ colors (never blue)', () => {
    expect(getCategoryInfo(0)?.key).toBe('baik');
    expect(getCategoryInfo(15.5)?.key).toBe('baik');
    expect(getCategoryInfo(15.5)?.markerFill).toBe('#16A34A');

    expect(getCategoryInfo(15.6)?.key).toBe('sedang');
    expect(getCategoryInfo(55.4)?.key).toBe('sedang');
    expect(getCategoryInfo(30)?.markerFill).toBe('#EAB308');

    expect(getCategoryInfo(55.5)?.key).toBe('tidak-sehat');
    expect(getCategoryInfo(150.4)?.key).toBe('tidak-sehat');
    expect(getCategoryInfo(80)?.markerFill).toBe('#EA580C');

    expect(getCategoryInfo(150.5)?.key).toBe('sangat-tidak-sehat');
    expect(getCategoryInfo(250.4)?.key).toBe('sangat-tidak-sehat');
    expect(getCategoryInfo(200)?.markerFill).toBe('#DC2626');

    expect(getCategoryInfo(250.5)?.key).toBe('berbahaya');
    expect(getCategoryInfo(350)?.markerFill).toBe('#7E22CE');
  });
});

describe('airQuality', () => {
  beforeEach(() => {
    clearAirQualityCache();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('parses live PM2.5 reading and computes 24h average ignoring null hourly entries', async () => {
    const nowJakartaIso = new Date(Date.now() + 25200 * 1000)
      .toISOString()
      .slice(0, 16);
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          timezone: 'Asia/Jakarta',
          utc_offset_seconds: 25200,
          current: { time: nowJakartaIso, pm2_5: 28.4 },
          hourly: { pm2_5: [20, null, 30, 40] },
        }),
        { status: 200 }
      )
    );

    const reading = await fetchCityAirQuality(-6.2088, 106.8456);
    expect(reading.status).toBe('ok');
    expect(reading.pm25Current).toBe(28.4);
    expect(reading.pm25Avg24h).toBe(30);
    expect(reading.isStale).toBe(false);
  });

  it('returns empty status and keeps null values as null (never 0)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          timezone: 'Asia/Jakarta',
          utc_offset_seconds: 25200,
          current: { time: '2026-12-23T12:00', pm2_5: null },
          hourly: { pm2_5: [null, null] },
        }),
        { status: 200 }
      )
    );

    const reading = await fetchCityAirQuality(-6.2088, 106.8456);
    expect(reading.status).toBe('empty');
    expect(reading.pm25Current).toBeNull();
    expect(reading.pm25Avg24h).toBeNull();
  });

  it('returns error status on HTTP failure or network error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('Server error', { status: 503 })
    );

    const reading = await fetchCityAirQuality(-6.2088, 106.8456);
    expect(reading.status).toBe('error');
    expect(reading.pm25Current).toBeNull();
  });

  it('marks reading as stale when timestamp is older than 3 hours', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-23T12:00:00Z'));

    // 4 hours earlier in UTC+0 -> stale (> 3h)
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          timezone: 'Asia/Jakarta',
          utc_offset_seconds: 25200,
          current: { time: '2026-12-23T15:00', pm2_5: 42.0 }, // 08:00Z = 4h ago
          hourly: { pm2_5: [40, 44] },
        }),
        { status: 200 }
      )
    );

    const reading = await fetchCityAirQuality(-6.2088, 106.8456);
    expect(reading.isStale).toBe(true);
    expect(reading.status).toBe('stale');
    expect(reading.pm25Current).toBe(42.0);
  });

  it('uses 10-minute in-memory cache and respects force option', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          timezone: 'Asia/Jakarta',
          utc_offset_seconds: 25200,
          current: { time: new Date().toISOString(), pm2_5: 14.2 },
          hourly: { pm2_5: [14.2] },
        }),
        { status: 200 }
      )
    );

    await fetchCityAirQuality(-6.9175, 107.6191);
    await fetchCityAirQuality(-6.9175, 107.6191);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await fetchCityAirQuality(-6.9175, 107.6191, { force: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('handles batch fetch for multiple cities', async () => {
    const cities: CityPoint[] = [
      {
        id: 'jakarta',
        name: 'Jakarta',
        fullName: 'DKI Jakarta',
        province: 'DKI Jakarta',
        island: 'Jawa',
        lat: -6.2088,
        lng: 106.8456,
      },
      {
        id: 'surabaya',
        name: 'Surabaya',
        fullName: 'Kota Surabaya',
        province: 'Jawa Timur',
        island: 'Jawa',
        lat: -7.2575,
        lng: 112.7521,
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          {
            timezone: 'Asia/Jakarta',
            utc_offset_seconds: 25200,
            current: { time: new Date().toISOString(), pm2_5: 35.5 },
            hourly: { pm2_5: [30, 41] },
          },
          {
            timezone: 'Asia/Jakarta',
            utc_offset_seconds: 25200,
            current: { time: new Date().toISOString(), pm2_5: 12.1 },
            hourly: { pm2_5: [10, 14.2] },
          },
        ]),
        { status: 200 }
      )
    );

    const results = await fetchBatchAirQuality(cities);
    expect(results.jakarta.pm25Current).toBe(35.5);
    expect(results.surabaya.pm25Current).toBe(12.1);
  });

  it('formats local data time with Indonesian zone label', () => {
    expect(formatLocalDataTime('2026-12-23T14:30', 'Asia/Jakarta')).toBe(
      '23 Des 2026, 14.30 WIB'
    );
    expect(formatLocalDataTime(null)).toBe('Waktu data belum tersedia');
  });
});

describe('locationSearch', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns exact match for unambiguous local city', async () => {
    const res = await searchIndonesianLocations('Kota Bogor');
    expect(res.status).toBe('exact');
    expect(res.candidates).toHaveLength(1);
    expect(res.candidates[0].name).toBe('Kota Bogor');
  });

  it('returns ambiguous for "Bogor" without silently picking one', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ results: [] }), { status: 200 })
    );

    const res = await searchIndonesianLocations('Bogor');
    expect(res.status).toBe('ambiguous');
    const names = res.candidates.map((c) => c.name);
    expect(names).toContain('Kota Bogor');
    expect(names).toContain('Kabupaten Bogor');
  });

  it('returns not_found when no Indonesian region matches (never defaults to Jakarta)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ results: [] }), { status: 200 })
    );

    const res = await searchIndonesianLocations('KotaFiktifXYZ123');
    expect(res.status).toBe('not_found');
    expect(res.candidates).toHaveLength(0);
  });
});
