async function getWalkingRoute(start, end) {
  const apiKey = process.env.ORS_API_KEY;

  if (!apiKey) {
    throw new Error('ORS API anahtari bulunamadi.');
  }

  const url =
    'https://api.heigit.org/openrouteservice/v2/directions/foot-walking/geojson';

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      coordinates: [
        [start.longitude, start.latitude],
        [end.longitude, end.latitude],
      ],
      instructions: false,
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    throw new Error(`Rota servisi hatasi: ${response.status}`);
  }

  const data = await response.json();
  const route = data.features?.[0];

  if (!route) {
    throw new Error('Yurume rotasi bulunamadi.');
  }

  return {
    coordinates: route.geometry.coordinates.map(
      ([longitude, latitude]) => ({
        latitude,
        longitude,
      })
    ),
    distance: route.properties.summary.distance,
    duration: route.properties.summary.duration,
  };
}

module.exports = { getWalkingRoute };