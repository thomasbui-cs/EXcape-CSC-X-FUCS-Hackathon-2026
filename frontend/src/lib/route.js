// The usual walk, and a walk around places that are still warm.
// Routes come from the Valhalla walking router, called directly (see mapServices.js).
import { circle, distanceToLine } from './geo.js';
import { heat } from './spots.js';
import { getWalkRoute } from './mapServices.js';

const MAX_EXTRA_MIN = 15;

function getRoute(from, to, polygons, signal) {
  return getWalkRoute(from, to, polygons, signal); // { minutes, metres, line: [[lat, lon], ...] }
}

// The routing service avoids areas completely, not a little. So: avoid every warm place near
// the usual walk; if that gives no route or a silly detour, let the coolest place back in and retry.
export async function routeAround(
  from,
  to,
  spots,
  states,
  now,
  breakUp,
  signal
) {
  const usual = await getRoute(from, to, [], signal);
  let warm = spots
    .map((s) => ({ s, h: heat(s, states[s.id], now, breakUp) }))
    .filter(
      ({ s, h }) => h > 0.05 && distanceToLine(s, usual.line) < s.radiusM * 1.5
    )
    .sort((a, b) => b.h - a.h);

  const candidates = warm.length;
  while (warm.length) {
    try {
      const r = await getRoute(
        from,
        to,
        warm.map(({ s }) => [circle(s, s.radiusM * 1.2)]),
        signal
      );
      if (r.minutes - usual.minutes <= MAX_EXTRA_MIN) {
        return {
          usual,
          heatbreak: r,
          avoided: warm.map((w) => w.s),
          partial: warm.length < candidates,
        };
      }
    } catch (error) {
      if (signal?.aborted) throw error;
      // no route with all of these avoided
    }
    warm = warm.slice(0, -1); // drop the coolest and retry
  }
  return { usual, heatbreak: usual, avoided: [], partial: candidates > 0 };
}
