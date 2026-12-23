"use client";

import React, { useState } from "react";
import { X } from "lucide-react";

type LegalModalType = "privacy" | "terms" | null;

export default function Footer() {
  const [activeModal, setActiveModal] = useState<LegalModalType>(null);

  return (
    <>
      <footer className="mt-auto border-t border-[#D2E3F4] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#1D4E89] to-[#2B6CB0] text-white"
                  aria-hidden="true"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="h-4 w-4"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 2.5L4.5 5.8v5.4c0 5.1 3.2 9.4 7.5 10.8 4.3-1.4 7.5-5.7 7.5-10.8V5.8L12 2.5z" />
                    <path d="M7.5 12c1.2-1.2 2.3-1.2 3.5 0s2.3 1.2 3.5 0 2-1 2.5-.5" />
                    <path d="M8.5 15.2c1-.9 1.9-.9 2.9 0s1.9.9 2.9 0" />
                  </svg>
                </div>
                <span className="text-base font-bold text-[#0F294A]">NapasAman</span>
              </div>
              <p className="max-w-xl text-xs leading-relaxed text-[#3E5C7E]">
                Informasi kualitas udara pada layanan ini bersifat informatif berdasarkan data
                pemodelan terbaru dan bukan merupakan pengukuran resmi ISPU tepat di lokasi Anda.
              </p>
              <p className="text-xs text-[#607D9E]">
                Data kualitas udara: Open-Meteo • Peta dasar: Natural Earth
              </p>
            </div>

            <div className="flex flex-col gap-2 text-xs text-[#3E5C7E] md:items-end">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setActiveModal("privacy")}
                  className="font-medium text-[#3E5C7E] hover:text-[#1D4E89] hover:underline"
                >
                  Kebijakan Privasi
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal("terms")}
                  className="font-medium text-[#3E5C7E] hover:text-[#1D4E89] hover:underline"
                >
                  Syarat &amp; Ketentuan
                </button>
              </div>
              <p className="text-[#607D9E]">© 2026 NapasAman</p>
            </div>
          </div>
        </div>
      </footer>

      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F294A]/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#D2E3F4] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 id="legal-modal-title" className="text-base font-bold text-[#0F294A]">
                {activeModal === "privacy" ? "Kebijakan Privasi" : "Syarat & Ketentuan"}
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#3E5C7E] hover:bg-[#F3F8FD] hover:text-[#0F294A]"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Tutup</span>
              </button>
            </div>

            {activeModal === "privacy" ? (
              <div className="space-y-2.5 text-sm leading-relaxed text-[#3E5C7E]">
                <p>
                  NapasAman tidak mewajibkan pendaftaran akun dan tidak menjual data pribadi
                  pengguna kepada pihak ketiga.
                </p>
                <p>
                  Pertanyaan yang Anda kirimkan melalui asisten Tanya NapasAman hanya diproses
                  untuk menjawab kebutuhan informasi kualitas udara pada sesi berlangsung.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 text-sm leading-relaxed text-[#3E5C7E]">
                <p>
                  NapasAman menyediakan ringkasan dan panduan umum kualitas udara PM2.5 sebagai
                  referensi harian masyarakat.
                </p>
                <p>
                  Informasi ini bukan pengganti pengukuran resmi ISPU di titik lokasi Anda dan
                  bukan nasihat medis profesional. Untuk kondisi kesehatan tertentu, ikuti arahan
                  tenaga kesehatan dan otoritas setempat.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
