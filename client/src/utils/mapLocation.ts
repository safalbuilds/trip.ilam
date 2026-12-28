// Location-picking helpers for the package "Add location" form.
// Uses OpenStreetMap's free Nominatim API (no key needed) for place search,
// plus a small parser for pasted Google Maps links as a manual fallback.

export interface PlaceSuggestion {
  displayName: string;
  lat: number;
  lng: number;
}

const NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search";

export const searchPlaces = async (query: string): Promise<PlaceSuggestion[]> => {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const url = `${NOMINATIM_SEARCH_URL}?format=jsonv2&limit=5&q=${encodeURIComponent(trimmed)}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error("Place search failed");

  const results: Array<{ display_name: string; lat: string; lon: string }> = await res.json();
  return results.map((r) => ({
    displayName: r.display_name,
    lat: parseFloat(r.lat),
    lng: parseFloat(r.lon),
  }));
};

export const buildGoogleMapsUrl = (lat: number, lng: number) =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

export const buildGoogleMapsEmbedUrl = (lat: number, lng: number) =>
  `https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed`;

export const parseGoogleMapsLink = (
  url: string,
): { lat: number; lng: number } | null => {
  const trimmed = url.trim();
  if (!trimmed) return null;

  const atMatch = trimmed.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };
  }

  const qMatch = trimmed.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (qMatch) {
    return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };
  }

  return null;
};

export const isGoogleMapsUrl = (value: string) =>
  /google\.com\/maps|goo\.gl\/maps|maps\.app\.goo\.gl/i.test(value.trim());