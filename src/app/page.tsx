"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { MONITORED_CITIES, type CityPoint } from "../data/cities";
import {
  fetchBatchAirQuality,
  fetchCityAirQuality,
  formatLocalDataTime,
  type AirQualityReading,
} from "../lib/airQuality";
import type { LocationCandidate } from "../lib/locationSearch";
import Header from "../components/Header";
import Footer from "../components/Footer";
import ChatbotWidget, { type ChatPrefillRequest } from "../components/ChatbotWidget";
import { NationalSummary } from "../components/NationalSummary";
import { LocationSearch } from "../components/LocationSearch";
import { IndonesiaMap } from "../components/IndonesiaMap";
import { MapLegend } from "../components/MapLegend";
import { CityDetailPanel } from "../components/CityDetailPanel";
import { TopCitiesList } from "../components/TopCitiesList";

export default function HomePage() {
  const [cities, setCities] = useState<CityPoint[]>(MONITORED_CITIES);
  const [readings, setReadings] = useState<Record<string, AirQualityReading>>({});
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isCityLoading, setIsCityLoading] = useState(false);
  const [hasInitialError, setHasInitialError] = useState(false);
  const [chatPrefill, setChatPrefill] = useState<ChatPrefillRequest | null>(null);
  const [chatOpenSignal, setChatOpenSignal] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      setIsInitialLoading(true);
      setHasInitialError(false);

      try {
        const batchResult = await fetchBatchAirQuality(MONITORED_CITIES);
        if (!active) return;

        setReadings(batchResult);

        const anyOk = Object.values(batchResult).some((r) => r.status === "ok");
        if (!anyOk) {
          setHasInitialError(true);
        }
      } catch {
        if (!active) return;
        setHasInitialError(true);
      } finally {
        if (active) {
          setIsInitialLoading(false);
        }
      }
    }

    void loadInitialData();

    return () => {
      active = false;
    };
  }, []);

  const selectedCity = useMemo(
    () => cities.find((c) => c.id === selectedCityId) ?? null,
    [cities, selectedCityId]
  );

  const selectedReading = selectedCity ? readings[selectedCity.id] : undefined;

  const latestUpdatedText = useMemo(() => {
    let latestUtcMs = -1;

    for (const reading of Object.values(readings)) {
      if (reading.status !== "ok" || !reading.dataTimeIso) continue;
      const iso = reading.dataTimeIso;
      const hasExplicitOffset = /(?:Z|[+-]\d{2}:\d{2})$/i.test(iso);
      let utcMs = NaN;
      if (hasExplicitOffset) {
        utcMs = Date.parse(iso);
      } else {
        const asUtcMs = Date.parse(`${iso}Z`);
        if (Number.isFinite(asUtcMs)) {
          utcMs = asUtcMs - (reading.utcOffsetSeconds ?? 0) * 1000;
        }
      }

      if (Number.isFinite(utcMs) && utcMs > latestUtcMs) {
        latestUtcMs = utcMs;
      }
    }

    if (latestUtcMs < 0) return null;

    const wibIso = new Date(latestUtcMs + 7 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 16);
    return formatLocalDataTime(wibIso, "Asia/Jakarta");
  }, [readings]);

  const handleSelectCity = useCallback((city: CityPoint) => {
    setSelectedCityId(city.id);
  }, []);

  const handleSelectLocation = useCallback(
    async (candidate: LocationCandidate) => {
      const existing = cities.find(
        (c) =>
          c.id === candidate.id ||
          (Math.abs(c.lat - candidate.lat) < 0.01 &&
            Math.abs(c.lng - candidate.lng) < 0.01)
      );

      const targetCity: CityPoint = existing ?? {
        id: candidate.id,
        name: candidate.name,
        fullName: candidate.name,
        province: candidate.province,
        island: candidate.island ?? "Indonesia",
        lat: candidate.lat,
        lng: candidate.lng,
      };

      if (!existing) {
        setCities((prev) => {
          if (prev.some((c) => c.id === targetCity.id)) return prev;
          return [...prev, targetCity];
        });
      }

      setSelectedCityId(targetCity.id);

      const cachedReading = readings[targetCity.id];
      if (!cachedReading || cachedReading.status === "error") {
        setIsCityLoading(true);
        try {
          const reading = await fetchCityAirQuality(targetCity.lat, targetCity.lng);
          setReadings((prev) => ({
            ...prev,
            [targetCity.id]: reading,
          }));
        } finally {
          setIsCityLoading(false);
        }
      }
    },
    [cities, readings]
  );

  const handleAskAboutCity = useCallback((city: CityPoint) => {
    const cityName = city.fullName || city.name;
    const locationLabel = city.province ? `${cityName}, ${city.province}` : cityName;
    setChatPrefill({
      text: `Saya [kondisi saya], mau [aktivitas dan durasi] di ${locationLabel}. Aman tidak?`,
      nonce: Date.now(),
    });
  }, []);

  const handleOpenChat = useCallback(() => {
    setChatOpenSignal((n) => n + 1);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F8FD]">
      <Header
        lastUpdatedText={latestUpdatedText}
        isLoading={isInitialLoading}
        hasError={hasInitialError}
        onOpenChat={handleOpenChat}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-5 sm:px-6">
        <NationalSummary
          cities={cities}
          readings={readings}
          isLoading={isInitialLoading}
        />

        <section aria-label="Pencarian Lokasi">
          <LocationSearch onSelectLocation={handleSelectLocation} />
        </section>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <IndonesiaMap
              cities={cities}
              readings={readings}
              selectedCityId={selectedCityId}
              onSelectCity={handleSelectCity}
              isLoading={isInitialLoading}
            />
            <MapLegend />
          </div>

          <aside className="space-y-4 lg:col-span-4">
            <CityDetailPanel
              city={selectedCity}
              reading={selectedReading}
              isLoading={isInitialLoading || isCityLoading}
              onAskAboutCity={handleAskAboutCity}
              onClose={() => setSelectedCityId(null)}
            />
            <TopCitiesList
              cities={cities}
              readings={readings}
              selectedCityId={selectedCityId}
              onSelectCity={handleSelectCity}
              isLoading={isInitialLoading}
            />
          </aside>
        </div>
      </main>

      <Footer />
      <ChatbotWidget prefill={chatPrefill} openSignal={chatOpenSignal} />
    </div>
  );
}
