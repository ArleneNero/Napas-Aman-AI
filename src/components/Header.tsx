"use client";

import React from "react";
import { Clock, MessageCircle, RefreshCw } from "lucide-react";

export interface HeaderProps {
  lastUpdatedText?: string | null;
  isLoading?: boolean;
  hasError?: boolean;
  onOpenChat?: () => void;
}

export default function Header({
  lastUpdatedText,
  isLoading = false,
  hasError = false,
  onOpenChat,
}: HeaderProps) {
  let statusText = "Belum ada data";
  if (isLoading) {
    statusText = "Memuat data...";
  } else if (lastUpdatedText) {
    statusText = lastUpdatedText;
  } else if (hasError) {
    statusText = "Data belum tersedia";
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#D2E3F4] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          {/* Shield + Wave Emblem */}
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#1D4E89] to-[#2B6CB0] text-white shadow-sm"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-6 w-6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2.5L4.5 5.8v5.4c0 5.1 3.2 9.4 7.5 10.8 4.3-1.4 7.5-5.7 7.5-10.8V5.8L12 2.5z" />
              <path d="M7.5 12c1.2-1.2 2.3-1.2 3.5 0s2.3 1.2 3.5 0 2-1 2.5-.5" />
              <path d="M8.5 15.2c1-.9 1.9-.9 2.9 0s1.9.9 2.9 0" />
            </svg>
          </div>

          <div>
            <h1 className="text-lg font-bold tracking-tight text-[#0F294A] sm:text-xl">
              NapasAman
            </h1>
            <p className="text-xs font-medium text-[#3E5C7E] sm:text-sm">
              Pemantauan Kualitas Udara Indonesia (PM2.5)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenChat && (
            <button
              type="button"
              onClick={onOpenChat}
              className="hidden items-center gap-1.5 rounded-full bg-[#1D4E89] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#163C6B] focus:outline-none focus:ring-2 focus:ring-[#1D4E89] focus:ring-offset-1 sm:inline-flex"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tanya NapasAman</span>
            </button>
          )}

          <div
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D2E3F4] bg-[#F3F8FD] px-3 py-1.5 text-xs font-medium text-[#3E5C7E]"
            aria-live="polite"
          >
            {isLoading ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#1D4E89]" aria-hidden="true" />
            ) : (
              <Clock className="h-3.5 w-3.5 text-[#1D4E89]" aria-hidden="true" />
            )}
            <span>Pembaruan: {statusText}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
