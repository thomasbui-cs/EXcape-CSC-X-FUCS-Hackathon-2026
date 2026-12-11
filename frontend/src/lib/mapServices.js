// Place search (Nominatim) and walking routes (Valhalla), called straight from the browser.
// These used to go through the NestJS backend; that logic now lives here.
//
// Both are free public OpenStreetMap services that allow about one request per second per app,
// so requests are queued, spaced out, and cached. Note: the limit is now per browser, not shared
// across all users — for heavy traffic, point VITE_VALHALLA_URL at your own Valhalla server.

const GEOCODER_URL = 'https://nominatim.openstreetmap.org/search';
const VALHALLA_URL =
  import.meta.env?.VITE_VALHALLA_URL ??
  'https://valhalla1.openstreetmap.de/route';

const MAX_CACHE = 500;
let minGapMs = 1100;
let queue = Promise.resolve();
let lastRequest = 0;
const placeCache = new Map();
const routeCache = new Map();

// Run tasks one at a time, at least minGapMs apart.
function throttled(task) {
  const run = queue.then(async () => {
    const wait = Math.max(0, minGapMs - (Date.now() - lastRequest));
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    lastRequest = Date.now();
    return task();
  });
  queue = run.catch(() => undefined);
  return run;
}

function remember(cache, key, value) {
  if (cache.size >= MAX_CACHE) cache.clear();
  cache.set(key, value);
  return value;
}

// For tests: clear caches and change the spacing between requests.
export function resetMapServices({ gapMs = 1100 } = {}) {
  minGapMs = gapMs;
  lastRequest = 0;
  queue = Promise.resolve();
  placeCache.clear();
  routeCache.clear();
}

// Returns [{ name, lat, lon }] (up to 5).
export async function searchPlaces(query, signal) {
  const q = query.trim();
  if (q.length < 3 || q.length > 200) {
    throw new Error('Enter between 3 and 200 characters');
  }
  const key = q.toLowerCase();
  if (placeCache.has(key)) return placeCache.get(key);

  return throttled(async () => {
    if (placeCache.has(key)) return placeCache.get(key);
    const url = new URL(GEOCODER_URL);
    url.searchParams.set('q', q);
    url.searchParams.set('format', 'json');
    url.searchParams.set('limit', '5');
    let data;
    try {
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error('Geocoder unavailable');
      data = await res.json();
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new Error('Search unavailable. Retry or place a pin on the map.', {
        cause: error,
      });
    }
    const places = data.map((place) => ({
      name: place.display_name,
      lat: Number(place.lat),
      lon: Number(place.lon),
    }));
    return remember(placeCache, key, places);
  });
}

// from/to are { lat, lon }; polygons is a list of [ring] where each ring is [lon, lat] pairs.
// Returns { minutes, metres, line: [[lat, lon], ...] }.
export async function getWalkRoute(from, to, polygons = [], signal) {
  const key = JSON.stringify([from.lon, from.lat, to.lon, to.lat, polygons]);
  if (routeCache.has(key)) return routeCache.get(key);

  return throttled(async () => {
    if (routeCache.has(key)) return routeCache.get(key);
    let res;
    let data;
    try {
      res = await fetch(VALHALLA_URL, {
        signal,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locations: [from, to].map(({ lon, lat }) => ({ lon, lat })),
          costing: 'pedestrian',
          format: 'osrm',
          shape_format: 'geojson',
          units: 'kilometers',
          exclude_polygons: polygons.map((polygon) => polygon[0]),
        }),
      });
      data = await res.json();
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new Error(
        'The public walking router is temporarily unavailable. Please retry.',
        { cause: error }
      );
    }
    if (!res.ok || data.code !== 'Ok') {
      throw new Error(data.error ?? data.message ?? 'No walking route found');
    }
    // Don't claim avoidance if the router says it ignored an option.
    if (polygons.length && data.warnings?.length) {
      throw new Error(
        'The routing service could not confirm hotspot avoidance'
      );
    }
    const result = data.routes?.[0];
    if (
      !Number.isFinite(result?.distance) ||
      !Number.isFinite(result?.duration) ||
      !Array.isArray(result?.geometry?.coordinates) ||
      result.geometry.coordinates.length < 2
    ) {
      throw new Error('Invalid walking route response');
    }
    return remember(routeCache, key, {
      metres: Math.round(result.distance),
      minutes: Math.round(result.duration / 60),
      line: result.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
    });
  });
}
