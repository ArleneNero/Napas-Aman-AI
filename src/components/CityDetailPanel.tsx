'use client';

import React from 'react';
import { Clock, MapPin, MessageCircle, ShieldAlert, X } from 'lucide-react';
import type { CityPoint } from '../data/cities';
import {
  formatLocalDataTime,
  type AirQualityReading,
} from '../lib/airQuality';
import { getCategoryInfo } from '../lib/categories';

export interface CityDetailPanelProps {
  city: CityPoint | null;
  reading: AirQualityReading | undefined;
  isLoading?: boolean;
  onAskAboutCity: (city: CityPoint) => void;
  onClose?: () => void;
}

export function CityDetailPanel({
  city,
  reading,
  isLoading = false,
  onAskAboutCity,
  onClose,
}: CityDetailPanelProps) {
  if (!city) {
    return (
      <section
        aria-label="Detail Kualitas Udara Kota"
        className="rounded-2xl border border-[#D2E3F4] bg-white p-5 shadow-sm"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0F294A]">
          <MapPin className="h-4 w-4 text-[#1D4E89]" aria-hidden="true" />
          <span>Detail Lokasi</span>
        </div>
        <p className="mt-2 text-sm text-[#3E5C7E]">
          Pilih salah satu titik kota pada peta, daftar kota teratas, atau cari
          daerahmu untuk melihat kondisi PM2.5 saat ini dan rata-rata 24 jam
          terakhir.
        </p>
      </section>
    );
  }

  const isCurrentValid =
    reading !== undefined &&
    reading.status === 'ok' &&
    reading.pm25Current !== null &&
    Number.isFinite(reading.pm25Current);

  const isAvg24hValid =
    reading !== undefined &&
    reading.status !== 'error' &&
    reading.pm25Avg24h !== null &&
    Number.isFinite(reading.pm25Avg24h);

  const category = isCurrentValid
    ? getCategoryInfo(reading.pm25Current)
    : null;

  const formattedTime = reading
    ? formatLocalDataTime(reading.dataTimeIso, reading.timezone)
    : 'Data belum tersedia';

  return (
    <section
      aria-label={`Detail Kualitas Udara ${city.fullName || city.name}`}
      className="rounded-2xl border border-[#D2E3F4] bg-white p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#3E5C7E]">
            <MapPin className="h-3.5 w-3.5 text-[#1D4E89]" aria-hidden="true" />
            <span className="truncate">{city.province}</span>
          </div>
          <h2 className="mt-0.5 truncate text-lg font-bold text-[#0F294A]">
            {city.fullName || city.name}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {category ? (
            <span
              className="inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
              style={{
                backgroundColor: category.bg,
                borderColor: category.border,
                color: category.text,
              }}
            >
              {category.label}
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center rounded-full border border-[#D2E3F4] bg-[#F3F8FD] px-2.5 py-0.5 text-xs font-medium text-[#3E5C7E]">
              {isLoading ? 'Memuat...' : 'Tidak tersedia'}
            </span>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel detail"
              className="rounded-lg p-1 text-[#607D9E] transition hover:bg-[#F3F8FD] hover:text-[#0F294A] sm:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* PM2.5 Current & 24h Average */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-[#D2E3F4] bg-[#F3F8FD] p-3">
          <div className="text-xs font-medium text-[#3E5C7E]">
            PM2.5 saat ini
          </div>
          <div className="mt-1">
            {isCurrentValid ? (
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-bold text-[#0F294A]">
                  {reading!.pm25Current!.toFixed(1)}
                </span>
                <span className="text-xs text-[#607D9E]">µg/m³</span>
              </div>
            ) : (
              <span className="text-sm font-semibold text-[#607D9E]">
                {isLoading ? 'Memuat...' : 'Data belum tersedia'}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#D2E3F4] bg-[#F3F8FD] p-3">
          <div className="text-xs font-medium text-[#3E5C7E]">
            Rata-rata 24 jam terakhir
          </div>
          <div className="mt-1">
            {isAvg24hValid ? (
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-bold text-[#0F294A]">
                  {reading!.pm25Avg24h!.toFixed(1)}
                </span>
                <span className="text-xs text-[#607D9E]">µg/m³</span>
              </div>
            ) : (
              <span className="text-sm font-semibold text-[#607D9E]">
                {isLoading ? 'Memuat...' : 'Data belum tersedia'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Local time & timezone */}
      <div className="mt-3 flex items-center gap-1.5 text-xs text-[#607D9E]">
        <Clock className="h-3.5 w-3.5 shrink-0 text-[#1D4E89]" aria-hidden="true" />
        <span>Waktu data: {formattedTime}</span>
      </div>

      {/* Stale or error notice */}
      {reading?.status === 'stale' && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#D2E3F4] bg-[#F3F8FD] p-3 text-xs text-[#3E5C7E]">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4E89]"
            aria-hidden="true"
          />
          <span>
            Data pemantauan terakhir sudah melewati batas waktu pembaruan.
          </span>
        </div>
      )}

      {/* Short safe advice */}
      <div className="mt-3 rounded-xl border border-[#D2E3F4] bg-white p-3">
        <div className="text-xs font-semibold text-[#0F294A]">
          Saran Aktivitas Singkat
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#3E5C7E]">
          {category
            ? category.advice
            : 'Data kualitas udara saat ini belum tersedia. Jika beraktivitas di luar ruangan dan merasa tidak nyaman, pertimbangkan mengurangi intensitas aktivitas atau gunakan masker.'}
        </p>
      </div>

      {/* Ask assistant button */}
      <button
        type="button"
        onClick={() => onAskAboutCity(city)}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1D4E89] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#163C6B] focus:outline-none focus:ring-2 focus:ring-[#1D4E89]/30"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        <span>Tanya tentang daerah ini</span>
      </button>
    </section>
  );
}
