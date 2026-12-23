'use client';

import React, { useMemo } from 'react';
import { Flame } from 'lucide-react';
import type { CityPoint } from '../data/cities';
import type { AirQualityReading } from '../lib/airQuality';
import { getCategoryInfo } from '../lib/categories';

export interface TopCitiesListProps {
  cities: CityPoint[];
  readings: Record<string, AirQualityReading>;
  selectedCityId: string | null;
  onSelectCity: (city: CityPoint) => void;
  isLoading?: boolean;
}

export function TopCitiesList({
  cities,
  readings,
  selectedCityId,
  onSelectCity,
  isLoading = false,
}: TopCitiesListProps) {
  const topCities = useMemo(() => {
    return cities
      .map((city) => ({
        city,
        reading: readings[city.id],
      }))
      .filter(
        (item): item is { city: CityPoint; reading: AirQualityReading & { pm25Current: number } } =>
          Boolean(
            item.reading &&
              item.reading.status === 'ok' &&
              item.reading.pm25Current !== null &&
              Number.isFinite(item.reading.pm25Current)
          )
      )
      .sort((a, b) => b.reading.pm25Current - a.reading.pm25Current)
      .slice(0, 5);
  }, [cities, readings]);

  return (
    <section
      aria-label="Kota dengan PM2.5 Tertinggi"
      className="rounded-2xl border border-[#D2E3F4] bg-white p-5 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F3F8FD] text-[#1D4E89]">
            <Flame className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="text-sm font-bold text-[#0F294A]">
            PM2.5 Tertinggi Saat Ini
          </h2>
        </div>
        <span className="text-xs text-[#607D9E]">5 teratas</span>
      </div>

      {topCities.length === 0 ? (
        <p className="mt-3 text-sm text-[#607D9E]">
          {isLoading
            ? 'Memuat daftar kota...'
            : 'Data pemantauan kota belum tersedia saat ini.'}
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {topCities.map(({ city, reading }, idx) => {
            const cat = getCategoryInfo(reading.pm25Current);
            const isSelected = city.id === selectedCityId;

            return (
              <li key={city.id}>
                <button
                  type="button"
                  onClick={() => onSelectCity(city)}
                  aria-pressed={isSelected}
                  aria-label={`${city.name}, ${city.province}: PM2.5 ${reading.pm25Current.toFixed(1)} µg/m³, kategori ${cat?.label ?? 'Tidak diketahui'}`}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                    isSelected
                      ? 'border-[#1D4E89] bg-[#F3F8FD]'
                      : 'border-[#D2E3F4] bg-white hover:bg-[#F3F8FD]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F3F8FD] text-xs font-bold text-[#1D4E89]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#0F294A]">
                        {city.name}
                      </div>
                      <div className="truncate text-xs text-[#607D9E]">
                        {city.province}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-bold text-[#0F294A]">
                      {reading.pm25Current.toFixed(1)}
                    </span>
                    {cat && (
                      <span
                        className="inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: cat.bg,
                          borderColor: cat.border,
                          color: cat.text,
                        }}
                      >
                        {cat.label}
                      </span>
                    )}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
