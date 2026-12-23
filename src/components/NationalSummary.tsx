'use client';

import React, { useMemo } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, MapPin } from 'lucide-react';
import type { CityPoint } from '../data/cities';
import type { AirQualityReading } from '../lib/airQuality';
import { getCategoryInfo } from '../lib/categories';

export interface NationalSummaryProps {
  cities: CityPoint[];
  readings: Record<string, AirQualityReading>;
  isLoading?: boolean;
}

export function NationalSummary({
  cities,
  readings,
  isLoading = false,
}: NationalSummaryProps) {
  const summary = useMemo(() => {
    const validEntries: { city: CityPoint; pm25: number }[] = [];

    for (const city of cities) {
      const reading = readings[city.id];
      if (
        reading &&
        reading.status === 'ok' &&
        reading.pm25Current !== null &&
        Number.isFinite(reading.pm25Current)
      ) {
        validEntries.push({ city, pm25: reading.pm25Current });
      }
    }

    if (validEntries.length === 0) {
      return {
        validCount: 0,
        totalCount: cities.length,
        average: null as number | null,
        highest: null as { city: CityPoint; pm25: number } | null,
        lowest: null as { city: CityPoint; pm25: number } | null,
      };
    }

    let sum = 0;
    let highest = validEntries[0];
    let lowest = validEntries[0];

    for (const entry of validEntries) {
      sum += entry.pm25;
      if (entry.pm25 > highest.pm25) highest = entry;
      if (entry.pm25 < lowest.pm25) lowest = entry;
    }

    return {
      validCount: validEntries.length,
      totalCount: cities.length,
      average: sum / validEntries.length,
      highest,
      lowest,
    };
  }, [cities, readings]);

  const avgCategory = getCategoryInfo(summary.average);
  const highCategory = getCategoryInfo(summary.highest?.pm25);
  const lowCategory = getCategoryInfo(summary.lowest?.pm25);

  return (
    <section
      aria-label="Ringkasan Kualitas Udara Nasional"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {/* Rata-rata Nasional */}
      <div className="rounded-2xl border border-[#D2E3F4] bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#3E5C7E]">
            Rata-rata Nasional
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F3F8FD] text-[#1D4E89]">
            <Activity className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-[#0F294A]">
            {summary.average !== null ? summary.average.toFixed(1) : '--'}
          </span>
          <span className="text-xs font-medium text-[#607D9E]">µg/m³ PM2.5</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {avgCategory ? (
            <span
              className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
              style={{
                backgroundColor: avgCategory.bg,
                borderColor: avgCategory.border,
                color: avgCategory.text,
              }}
            >
              {avgCategory.label}
            </span>
          ) : (
            <span className="text-xs text-[#607D9E]">
              {isLoading ? 'Memuat data pemantauan...' : 'Data belum tersedia'}
            </span>
          )}
        </div>
        <p className="mt-2 text-xs text-[#607D9E]">
          {summary.validCount > 0
            ? `Berdasarkan ${summary.validCount} titik kota yang dipantau saat ini`
            : isLoading
              ? 'Sedang mengambil data terbaru...'
              : 'Belum ada titik pemantauan yang valid'}
        </p>
      </div>

      {/* Kota Tertinggi */}
      <div className="rounded-2xl border border-[#D2E3F4] bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#3E5C7E]">
            PM2.5 Tertinggi
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F3F8FD] text-[#1D4E89]">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-[#0F294A]">
            {summary.highest ? summary.highest.pm25.toFixed(1) : '--'}
          </span>
          <span className="text-xs font-medium text-[#607D9E]">µg/m³</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {highCategory && summary.highest ? (
            <>
              <span
                className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: highCategory.bg,
                  borderColor: highCategory.border,
                  color: highCategory.text,
                }}
              >
                {highCategory.label}
              </span>
              <span className="truncate text-xs font-medium text-[#0F294A]">
                {summary.highest.city.name}
              </span>
            </>
          ) : (
            <span className="text-xs text-[#607D9E]">
              {isLoading ? 'Memuat...' : 'Data belum tersedia'}
            </span>
          )}
        </div>
        {summary.highest && (
          <p className="mt-1 truncate text-xs text-[#607D9E]">
            {summary.highest.city.province}
          </p>
        )}
      </div>

      {/* Kota Terendah */}
      <div className="rounded-2xl border border-[#D2E3F4] bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#3E5C7E]">
            PM2.5 Terendah
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F3F8FD] text-[#1D4E89]">
            <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-[#0F294A]">
            {summary.lowest ? summary.lowest.pm25.toFixed(1) : '--'}
          </span>
          <span className="text-xs font-medium text-[#607D9E]">µg/m³</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {lowCategory && summary.lowest ? (
            <>
              <span
                className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: lowCategory.bg,
                  borderColor: lowCategory.border,
                  color: lowCategory.text,
                }}
              >
                {lowCategory.label}
              </span>
              <span className="truncate text-xs font-medium text-[#0F294A]">
                {summary.lowest.city.name}
              </span>
            </>
          ) : (
            <span className="text-xs text-[#607D9E]">
              {isLoading ? 'Memuat...' : 'Data belum tersedia'}
            </span>
          )}
        </div>
        {summary.lowest && (
          <p className="mt-1 truncate text-xs text-[#607D9E]">
            {summary.lowest.city.province}
          </p>
        )}
      </div>

      {/* Cakupan Pemantauan */}
      <div className="rounded-2xl border border-[#D2E3F4] bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#3E5C7E]">
            Cakupan Pemantauan
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F3F8FD] text-[#1D4E89]">
            <MapPin className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-[#0F294A]">
            {summary.validCount > 0 ? summary.validCount : '--'}
          </span>
          <span className="text-xs font-medium text-[#607D9E]">
            dari {summary.totalCount} titik kota
          </span>
        </div>
        <p className="mt-2 text-xs text-[#3E5C7E]">
          {summary.validCount > 0
            ? 'Menampilkan pembacaan PM2.5 terbaru yang tervalidasi.'
            : isLoading
              ? 'Menghubungkan ke sumber pemantauan...'
              : 'Data pemantauan belum tersedia saat ini.'}
        </p>
      </div>
    </section>
  );
}
