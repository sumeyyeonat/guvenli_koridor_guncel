import type { Coordinate } from '../types/location';
export async function geocodeAddress(query: string): Promise<Coordinate | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(
    query
  )}`;

  const response = await fetch(url, {
    headers: {
      'Accept-Language': 'tr',
    },
  });

  if (!response.ok) {
    throw new Error('Arama servisine ulaşılamadı.');
  }

  const results = await response.json();

  if (results.length === 0) {
    return null;
  }

  return {
    latitude: Number(results[0].lat),
    longitude: Number(results[0].lon),
  };
}