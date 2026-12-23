import { INDONESIA_LOCAL_CATALOG } from '../data/cities';

export interface LocationCandidate {
  id: string;
  name: string;
  province: string;
  island?: string;
  lat: number;
  lng: number;
}

export interface LocationSearchResult {
  status: 'exact' | 'ambiguous' | 'not_found' | 'error';
  candidates: LocationCandidate[];
  query: string;
}

interface GeocodingResultItem {
  id?: number;
  name?: string;
  latitude?: number;
  longitude?: number;
  country_code?: string;
  admin1?: string;
  admin2?: string;
}

interface GeocodingApiResponse {
  results?: GeocodingResultItem[];
}

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function stripAdminPrefix(value: string): string {
  return normalizeText(value).replace(/^(kota|kabupaten|kab\.?)\s+/i, '');
}

function isNearDuplicate(a: LocationCandidate, b: LocationCandidate): boolean {
  const latDiff = Math.abs(a.lat - b.lat);
  const lngDiff = Math.abs(a.lng - b.lng);
  if (latDiff > 0.18 || lngDiff > 0.18) return false;

  const nameA = stripAdminPrefix(a.name);
  const nameB = stripAdminPrefix(b.name);
  const hasDistinctAdminA = /^(kota|kabupaten)\s+/i.test(a.name);
  const hasDistinctAdminB = /^(kota|kabupaten)\s+/i.test(b.name);

  if (
    hasDistinctAdminA &&
    hasDistinctAdminB &&
    normalizeText(a.name) !== normalizeText(b.name)
  ) {
    return false;
  }

  return nameA === nameB || nameA.includes(nameB) || nameB.includes(nameA);
}

function searchLocalCatalog(normalizedQuery: string): {
  exact: LocationCandidate[];
  partial: LocationCandidate[];
} {
  const exact: LocationCandidate[] = [];
  const partial: LocationCandidate[] = [];

  for (const city of INDONESIA_LOCAL_CATALOG) {
    const nameNorm = normalizeText(city.name);
    const fullNorm = normalizeText(city.fullName);
    const provNorm = normalizeText(city.province);
    const combinedNorm = `${fullNorm}, ${provNorm}`;
    const shortCombinedNorm = `${nameNorm}, ${provNorm}`;

    const candidate: LocationCandidate = {
      id: city.id,
      name: city.fullName,
      province: city.province,
      island: city.island,
      lat: city.lat,
      lng: city.lng,
    };

    if (
      nameNorm === normalizedQuery ||
      fullNorm === normalizedQuery ||
      combinedNorm === normalizedQuery ||
      shortCombinedNorm === normalizedQuery
    ) {
      exact.push(candidate);
    } else if (
      fullNorm.includes(normalizedQuery) ||
      nameNorm.includes(normalizedQuery) ||
      combinedNorm.includes(normalizedQuery) ||
      stripAdminPrefix(city.fullName) === normalizedQuery
    ) {
      partial.push(candidate);
    }
  }

  return { exact, partial };
}

export async function searchIndonesianLocations(
  query: string
): Promise<LocationSearchResult> {
  const trimmed = query.trim();
  const normalizedQuery = normalizeText(trimmed);

  if (normalizedQuery.length < 2) {
    return { status: 'not_found', candidates: [], query: trimmed };
  }

  const local = searchLocalCatalog(normalizedQuery);

  // If the user typed an unambiguous exact local match (e.g. "Kota Bogor" or "Jakarta")
  // and there are no conflicting partial matches of a different admin unit, return immediately.
  if (local.exact.length === 1 && local.partial.length === 0) {
    return {
      status: 'exact',
      candidates: local.exact,
      query: trimmed,
    };
  }

  const localMatches = [...local.exact, ...local.partial];

  // If local matches already show clear ambiguity (e.g. "Bogor" -> Kota Bogor & Kabupaten Bogor),
  // we can still enrich with remote or return directly; querying remote keeps non-catalog
  // results discoverable while preserving local Kota/Kabupaten distinctions.
  let remoteCandidates: LocationCandidate[] = [];
  let remoteFailed = false;

  try {
    const params = new URLSearchParams({
      name: trimmed,
      count: '10',
      language: 'id',
      format: 'json',
      countryCode: 'ID',
    });
    const response = await fetch(`${GEOCODING_URL}?${params.toString()}`);
    if (!response.ok) {
      remoteFailed = true;
    } else {
      const data: GeocodingApiResponse = await response.json();
      const items = Array.isArray(data.results) ? data.results : [];
      remoteCandidates = items
        .filter(
          (item): item is Required<Pick<GeocodingResultItem, 'name' | 'latitude' | 'longitude'>> &
            GeocodingResultItem =>
            typeof item.name === 'string' &&
            typeof item.latitude === 'number' &&
            typeof item.longitude === 'number' &&
            (!item.country_code || item.country_code.toUpperCase() === 'ID')
        )
        .map((item) => ({
          id: `geo-${item.id ?? `${item.latitude.toFixed(3)}-${item.longitude.toFixed(3)}`}`,
          name: item.name,
          province: item.admin1 ?? item.admin2 ?? 'Indonesia',
          lat: item.latitude,
          lng: item.longitude,
        }));
    }
  } catch {
    remoteFailed = true;
  }

  if (remoteFailed && localMatches.length === 0) {
    return { status: 'error', candidates: [], query: trimmed };
  }

  const merged: LocationCandidate[] = [...localMatches];
  for (const remote of remoteCandidates) {
    const duplicate = merged.some((existing) => isNearDuplicate(existing, remote));
    if (!duplicate) {
      merged.push(remote);
    }
  }

  if (merged.length === 0) {
    return { status: 'not_found', candidates: [], query: trimmed };
  }

  if (merged.length === 1) {
    return { status: 'exact', candidates: merged, query: trimmed };
  }

  return { status: 'ambiguous', candidates: merged, query: trimmed };
}
