import type { Coordinate } from '../types/location';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

export interface WalkingRoute {
  coordinates: Coordinate[];
  distance: number;
  duration: number;
}

export async function getWalkingRoute(
  start: Coordinate,
  end: Coordinate
): Promise<WalkingRoute> {

  if (!API_URL) {
    throw new Error('Backend adresi tanimlanmamis.');
  }

  const response = await fetch(`${API_URL}/api/route`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      start,
      end,
    }),
  });

  if (!response.ok) {
    throw new Error('Yurume rotasi hesaplanamadi.');
  }

  const result = await response.json();

  if (!result.success || !result.data) {
    throw new Error('Rota bulunamadi.');
  }

  return result.data;
}