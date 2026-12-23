'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { Loader2, MapPin, Search, X } from 'lucide-react';
import {
  searchIndonesianLocations,
  type LocationCandidate,
  type LocationSearchResult,
} from '../lib/locationSearch';

export interface LocationSearchProps {
  onSelectLocation: (candidate: LocationCandidate) => void;
  className?: string;
}

export function LocationSearch({
  onSelectLocation,
  className = '',
}: LocationSearchProps) {
  const inputId = useId();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState('');
  const [result, setResult] = useState<LocationSearchResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResult(null);
      setIsOpen(false);
      setIsSearching(false);
      setActiveIndex(-1);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await searchIndonesianLocations(trimmed);
        if (!cancelled) {
          setResult(res);
          setIsOpen(true);
          setActiveIndex(-1);
        }
      } catch {
        if (!cancelled) {
          setResult({
            status: 'error',
            candidates: [],
            query: trimmed,
          });
          setIsOpen(true);
        }
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  function handleSelect(candidate: LocationCandidate) {
    setQuery(`${candidate.name}, ${candidate.province}`);
    setIsOpen(false);
    setActiveIndex(-1);
    onSelectLocation(candidate);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    setIsSearching(true);
    try {
      const res = await searchIndonesianLocations(trimmed);
      setResult(res);
      setActiveIndex(-1);

      if (res.status === 'exact' && res.candidates.length === 1) {
        handleSelect(res.candidates[0]);
      } else {
        setIsOpen(true);
      }
    } catch {
      setResult({
        status: 'error',
        candidates: [],
        query: trimmed,
      });
      setIsOpen(true);
    } finally {
      setIsSearching(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!isOpen || !result || result.candidates.length === 0) {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
      return;
    }

    const count = result.candidates.length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % count);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? count - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(result.candidates[activeIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
    }
  }

  const candidates = result?.candidates ?? [];

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <form onSubmit={handleSubmit} role="search" className="relative flex gap-2">
        <label htmlFor={inputId} className="sr-only">
          Cari kota atau kabupaten di Indonesia
        </label>
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#607D9E]"
            aria-hidden="true"
          />
          <input
            id={inputId}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              if (result) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Cari kota atau kabupaten (mis. Kota Bogor, Surabaya, Makassar)..."
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-activedescendant={
              activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
            }
            className="w-full rounded-xl border border-[#D2E3F4] bg-white py-2.5 pl-10 pr-9 text-sm text-[#0F294A] placeholder-[#607D9E] shadow-sm transition focus:border-[#1D4E89] focus:outline-none focus:ring-2 focus:ring-[#1D4E89]/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResult(null);
                setIsOpen(false);
                setActiveIndex(-1);
              }}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#607D9E] hover:bg-[#F3F8FD] hover:text-[#0F294A]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={isSearching || query.trim().length < 2}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4E89] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#163C6B] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSearching ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="h-4 w-4" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">Cari</span>
        </button>
      </form>

      {isOpen && result && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Hasil pencarian lokasi"
          className="absolute left-0 right-0 z-30 mt-2 max-h-72 overflow-y-auto rounded-2xl border border-[#D2E3F4] bg-white p-2 shadow-lg"
        >
          {result.status === 'ambiguous' && (
            <p className="px-3 py-1.5 text-xs font-semibold text-[#1D4E89]">
              Ditemukan beberapa daerah yang cocok. Silakan pilih salah satu:
            </p>
          )}

          {candidates.length > 0 && (
            <ul className="space-y-1">
              {candidates.map((cand, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li key={cand.id}>
                    <button
                      id={`${listboxId}-opt-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => handleSelect(cand)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition ${
                        isActive
                          ? 'bg-[#F3F8FD] text-[#1D4E89]'
                          : 'text-[#0F294A] hover:bg-[#F3F8FD]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <MapPin
                          className="h-4 w-4 shrink-0 text-[#1D4E89]"
                          aria-hidden="true"
                        />
                        <span className="truncate font-medium">{cand.name}</span>
                      </span>
                      <span className="shrink-0 text-xs text-[#3E5C7E]">
                        {cand.province}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {result.status === 'not_found' && (
            <div className="px-3 py-3 text-sm text-[#3E5C7E]">
              Lokasi &ldquo;{result.query}&rdquo; tidak ditemukan. Coba tulis
              nama kota atau kabupaten beserta provinsinya (contoh: Kota Bogor,
              Jawa Barat).
            </div>
          )}

          {result.status === 'error' && (
            <div className="px-3 py-3 text-sm text-[#3E5C7E]">
              Pencarian lokasi sedang tidak tersedia. Silakan coba lagi beberapa
              saat lagi.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
