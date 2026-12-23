'use client';

import React from 'react';
import { Info } from 'lucide-react';
import { CATEGORIES } from '../lib/categories';

export function MapLegend() {
  return (
    <section
      aria-label="Legenda Kategori Kualitas Udara PM2.5"
      className="rounded-2xl border border-[#D2E3F4] bg-white p-4 shadow-sm"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-[#3E5C7E]">
            Kategori PM2.5:
          </span>
          {CATEGORIES.map((cat) => (
            <div
              key={cat.key}
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium"
              style={{
                backgroundColor: cat.bg,
                borderColor: cat.border,
                color: cat.text,
              }}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: cat.markerFill }}
                aria-hidden="true"
              />
              <span className="font-semibold">{cat.label}</span>
              <span className="opacity-90">({cat.rangeLabel})</span>
            </div>
          ))}
        </div>

        <p className="flex items-start gap-1.5 text-xs text-[#607D9E] lg:max-w-md lg:text-right">
          <Info
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D4E89]"
            aria-hidden="true"
          />
          <span>
            Visualisasi berdasarkan data kualitas udara terbaru dan bukan
            pengukuran resmi tepat di lokasi pengguna.
          </span>
        </p>
      </div>
    </section>
  );
}
