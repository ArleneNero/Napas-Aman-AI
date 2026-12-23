'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Flame, Minus, Plus, RotateCcw } from 'lucide-react';
import { ISLAND_LABELS, type CityPoint } from '../data/cities';
import { REGION_GEOJSON } from '../data/indonesiaGeo';
import type { AirQualityReading } from '../lib/airQuality';
import { getCategoryInfo } from '../lib/categories';

export interface IndonesiaMapProps {
  cities: CityPoint[];
  readings: Record<string, AirQualityReading>;
  selectedCityId: string | null;
  onSelectCity: (city: CityPoint) => void;
  isLoading?: boolean;
}

export function IndonesiaMap({
  cities,
  readings,
  selectedCityId,
  onSelectCity,
  isLoading = false,
}: IndonesiaMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(
    null
  );

  const [isMounted, setIsMounted] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 960, height: 520 });
  const [transform, setTransform] = useState<d3.ZoomTransform>(
    d3.zoomIdentity
  );
  const [heatmapEnabled, setHeatmapEnabled] = useState(true);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setDimensions({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { indonesiaFeature, neighborFeatures } = useMemo(() => {
    const indonesia =
      REGION_GEOJSON.features.find(
        (f) => f.id === '360' || f.properties?.name === 'Indonesia'
      ) ?? REGION_GEOJSON;
    const neighbors = REGION_GEOJSON.features.filter(
      (f) => f.id !== '360' && f.properties?.name !== 'Indonesia'
    );
    return { indonesiaFeature: indonesia, neighborFeatures: neighbors };
  }, []);

  const { projection, pathGenerator, graticulePath } = useMemo(() => {
    const padX = Math.max(20, dimensions.width * 0.03);
    const padY = Math.max(20, dimensions.height * 0.05);
    const proj = d3
      .geoMercator()
      .fitExtent(
        [
          [padX, padY],
          [dimensions.width - padX, dimensions.height - padY],
        ],
        indonesiaFeature as d3.GeoPermissibleObjects
      );
    const path = d3.geoPath().projection(proj);
    const graticule = d3.geoGraticule().step([5, 5])();
    return {
      projection: proj,
      pathGenerator: path,
      graticulePath: path(graticule) ?? '',
    };
  }, [dimensions, indonesiaFeature]);

  useEffect(() => {
    if (!isMounted) return;
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 8])
      .on('zoom', (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
        setTransform(event.transform);
      });

    zoomBehaviorRef.current = zoom;
    const selection = d3.select(svgEl);
    selection.call(zoom);

    return () => {
      selection.on('.zoom', null);
    };
  }, [isMounted]);

  useEffect(() => {
    if (!selectedCityId) return;
    const city = cities.find((c) => c.id === selectedCityId);
    const svgEl = svgRef.current;
    const zoom = zoomBehaviorRef.current;
    if (!city || !svgEl || !zoom) return;

    const coords = projection([city.lng, city.lat]);
    if (!coords) return;

    const targetScale = Math.max(transform.k, 2.4);
    const tx = dimensions.width / 2 - coords[0] * targetScale;
    const ty = dimensions.height / 2 - coords[1] * targetScale;
    const nextTransform = d3.zoomIdentity.translate(tx, ty).scale(targetScale);

    d3.select(svgEl)
      .transition()
      .duration(450)
      .call(zoom.transform, nextTransform);
  }, [selectedCityId]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleZoomIn() {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(250)
      .call(zoomBehaviorRef.current.scaleBy, 1.5);
  }

  function handleZoomOut() {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(250)
      .call(zoomBehaviorRef.current.scaleBy, 1 / 1.5);
  }

  function handleResetZoom() {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(350)
      .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
  }

  const invScale = 1 / Math.sqrt(Math.max(1, transform.k));

  return (
    <div
      ref={containerRef}
      className="relative h-[440px] w-full overflow-hidden rounded-2xl border border-[#D2E3F4] bg-[#F2F4F7] shadow-sm sm:h-[520px] lg:h-[580px]"
    >
      {/* Controls bar */}
      <div className="pointer-events-none absolute left-3 right-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setHeatmapEnabled((v) => !v)}
          aria-pressed={heatmapEnabled}
          className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-sm transition ${
            heatmapEnabled
              ? 'border-[#1D4E89] bg-[#1D4E89] text-white hover:bg-[#163C6B]'
              : 'border-[#D2E3F4] bg-white text-[#0F294A] hover:bg-[#F3F8FD]'
          }`}
        >
          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Heatmap: {heatmapEnabled ? 'Aktif' : 'Nonaktif'}</span>
        </button>

        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-[#D2E3F4] bg-white/95 p-1 shadow-sm backdrop-blur-sm">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Perbesar peta"
            title="Perbesar (+)"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#0F294A] transition hover:bg-[#F3F8FD]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Perkecil peta"
            title="Perkecil (-)"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#0F294A] transition hover:bg-[#F3F8FD]"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span
            aria-label="Skala zoom"
            className="min-w-[2.75rem] px-1 text-center text-xs font-semibold text-[#3E5C7E]"
          >
            {transform.k.toFixed(1)}x
          </span>
          <button
            type="button"
            onClick={handleResetZoom}
            aria-label="Reset posisi peta"
            title="Reset"
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#1D4E89] transition hover:bg-[#F3F8FD]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-xl border border-[#D2E3F4] bg-white/95 px-3 py-1.5 text-xs font-medium text-[#1D4E89] shadow-sm">
          Memuat data kualitas udara...
        </div>
      )}

      {/* SVG Map */}
      {!isMounted ? (
        <div
          role="status"
          aria-label="Menyiapkan peta Indonesia"
          className="flex h-full w-full items-center justify-center bg-[#F2F4F7] text-xs font-medium text-[#607D9E]"
        >
          Menyiapkan peta Indonesia...
        </div>
      ) : (
        <svg
          ref={svgRef}
          width={dimensions.width}
          height={dimensions.height}
          viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
          role="img"
          aria-label="Peta Pemantauan Kualitas Udara PM2.5 Indonesia"
          className="block h-full w-full cursor-grab active:cursor-grabbing"
          style={{ backgroundColor: '#F2F4F7', touchAction: 'none' }}
        >
        <defs>
          <clipPath id="indonesia-land-clip">
            <path
              d={
                pathGenerator(indonesiaFeature as d3.GeoPermissibleObjects) ?? ''
              }
            />
          </clipPath>

          <filter
            id="heatmap-blur"
            x="-35%"
            y="-35%"
            width="170%"
            height="170%"
          >
            <feGaussianBlur stdDeviation="8" />
          </filter>

          {cities.map((city) => {
            const reading = readings[city.id];
            const isValid =
              reading &&
              reading.status === 'ok' &&
              reading.pm25Current !== null;
            const cat = isValid ? getCategoryInfo(reading.pm25Current) : null;
            if (!cat) return null;

            return (
              <radialGradient
                key={`grad-${city.id}`}
                id={`heat-${city.id}`}
                cx="50%"
                cy="50%"
                r="50%"
              >
                <stop offset="0%" stopColor={cat.heatCore} stopOpacity="0.78" />
                <stop offset="50%" stopColor={cat.heatMid} stopOpacity="0.42" />
                <stop offset="100%" stopColor={cat.heatMid} stopOpacity="0" />
              </radialGradient>
            );
          })}
        </defs>

        <g
          transform={`translate(${transform.x},${transform.y}) scale(${transform.k})`}
        >
          {/* Graticule */}
          <path
            d={graticulePath}
            fill="none"
            stroke="#E2E5EA"
            strokeWidth={0.75 / transform.k}
          />

          {/* Neighbor countries */}
          {neighborFeatures.map((feature, index) => (
            <path
              key={`neighbor-${feature.id ?? 'unknown'}-${index}`}
              d={pathGenerator(feature as d3.GeoPermissibleObjects) ?? ''}
              fill="#E6E8EC"
              stroke="#D0D5DD"
              strokeWidth={0.8 / transform.k}
            />
          ))}

          {/* Indonesia land */}
          <path
            d={
              pathGenerator(indonesiaFeature as d3.GeoPermissibleObjects) ?? ''
            }
            fill="#FAF9F6"
            stroke="#8D95A0"
            strokeWidth={1.1 / transform.k}
          />

          {/* Island labels */}
          {ISLAND_LABELS.map((island) => {
            const pt = projection([island.lng, island.lat]);
            if (!pt) return null;
            return (
              <text
                key={island.name}
                x={pt[0]}
                y={pt[1]}
                textAnchor="middle"
                fill="#6B7280"
                fontSize={10 * invScale}
                fontWeight={600}
                letterSpacing="0.08em"
                className="pointer-events-none select-none uppercase"
              >
                {island.name}
              </text>
            );
          })}

          {/* Heatmap blobs */}
          {heatmapEnabled && (
            <g className="pointer-events-none">
              {/* Subtle coastal halo for small islands */}
              <g opacity={0.28} filter="url(#heatmap-blur)">
                {cities.map((city) => {
                  const reading = readings[city.id];
                  const isValid =
                    reading &&
                    reading.status === 'ok' &&
                    reading.pm25Current !== null;
                  const cat = isValid
                    ? getCategoryInfo(reading.pm25Current)
                    : null;
                  if (!cat) return null;

                  const pt = projection([city.lng, city.lat]);
                  if (!pt) return null;

                  return (
                    <circle
                      key={`heat-halo-${city.id}`}
                      cx={pt[0]}
                      cy={pt[1]}
                      r={cat.heatRadius * 0.85 * invScale}
                      fill={`url(#heat-${city.id})`}
                    />
                  );
                })}
              </g>

              {/* Main clipped landmass heatmap */}
              <g
                clipPath="url(#indonesia-land-clip)"
                filter="url(#heatmap-blur)"
              >
                {cities.map((city) => {
                  const reading = readings[city.id];
                  const isValid =
                    reading &&
                    reading.status === 'ok' &&
                    reading.pm25Current !== null;
                  const cat = isValid
                    ? getCategoryInfo(reading.pm25Current)
                    : null;
                  if (!cat) return null;

                  const pt = projection([city.lng, city.lat]);
                  if (!pt) return null;

                  return (
                    <circle
                      key={`heat-blob-${city.id}`}
                      cx={pt[0]}
                      cy={pt[1]}
                      r={cat.heatRadius * 1.2 * invScale}
                      fill={`url(#heat-${city.id})`}
                    />
                  );
                })}
              </g>
            </g>
          )}

          {/* Crisp Indonesia coastline above heatmap */}
          <path
            d={
              pathGenerator(indonesiaFeature as d3.GeoPermissibleObjects) ?? ''
            }
            fill="none"
            stroke="#78828E"
            strokeWidth={1.0 / transform.k}
            className="pointer-events-none"
          />

          {/* City markers */}
          {cities.map((city) => {
            const pt = projection([city.lng, city.lat]);
            if (!pt) return null;

            const reading = readings[city.id];
            const isValid =
              reading &&
              reading.status === 'ok' &&
              reading.pm25Current !== null;
            const pm25 = isValid ? reading.pm25Current : null;
            const cat = isValid ? getCategoryInfo(pm25) : null;
            const isSelected = city.id === selectedCityId;

            const fill = cat ? cat.markerFill : '#CBD5E1';
            const textColor = cat ? cat.markerText : '#334155';
            const valueText =
              pm25 !== null ? String(Math.round(pm25)) : '—';
            const categoryText = cat ? cat.label : 'Data belum tersedia';

            const dx = (city.labelDx ?? 0) * invScale;
            const dy = (city.labelDy ?? 0) * invScale;

            return (
              <g
                key={city.id}
                transform={`translate(${pt[0]},${pt[1]}) scale(${invScale})`}
                role="button"
                tabIndex={0}
                aria-label={`${city.name}, ${city.province}: PM2.5 ${
                  pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : 'belum tersedia'
                }, kategori ${categoryText}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCity(city);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    onSelectCity(city);
                  }
                }}
                className="city-marker cursor-pointer focus:outline-none"
              >
                {isSelected && (
                  <circle
                    cx={0}
                    cy={0}
                    r={18}
                    fill="none"
                    stroke="#0F294A"
                    strokeWidth={2.2}
                    className="selected-pulse"
                  />
                )}

                <rect
                  x={-16}
                  y={-11}
                  width={32}
                  height={22}
                  rx={11}
                  fill={fill}
                  stroke={isSelected ? '#0F294A' : '#FFFFFF'}
                  strokeWidth={isSelected ? 2.2 : 1.5}
                  className="marker-pill"
                />

                <text
                  x={0}
                  y={3.5}
                  textAnchor="middle"
                  fill={textColor}
                  fontSize={10.5}
                  fontWeight={700}
                >
                  {valueText}
                </text>

                {/* City name + category label */}
                <g transform={`translate(${dx}, ${18 + dy})`}>
                  <text
                    x={0}
                    y={0}
                    textAnchor="middle"
                    fill="#0F294A"
                    fontSize={9.5}
                    fontWeight={600}
                    stroke="#FAF9F6"
                    strokeWidth={2.5}
                    paintOrder="stroke"
                  >
                    {city.name}
                  </text>
                  {cat && (
                    <text
                      x={0}
                      y={10}
                      textAnchor="middle"
                      fill="#475569"
                      fontSize={8}
                      fontWeight={500}
                      stroke="#FAF9F6"
                      strokeWidth={2}
                      paintOrder="stroke"
                    >
                      {cat.label}
                    </text>
                  )}
                </g>
              </g>
            );
          })}
        </g>
        </svg>
      )}
    </div>
  );
}
