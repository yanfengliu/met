// Generated from Simu/runtime/contact.ts. Edit the source in Simu.
// MIT (c) 2026 Yanfeng Liu. Source SHA-256 2163461731c8c50b407ead5ed0b40acd51bde20e27031c36708ad596bd1513d2
/** Time of closest approach of a relative position and velocity on a closed
 * interval. With duration 1 and a displacement, this is segment projection.
 * A stationary pair has its first minimum at time zero. */
export function closestApproachTime(
  x: number, y: number, vx: number, vy: number, duration = 1, stationarySpeedSquared = 0,
): number {
  if (!(duration >= 0 && stationarySpeedSquared >= 0)) throw new RangeError('Invalid approach interval');
  const speedSquared = vx * vx + vy * vy;
  if (speedSquared <= stationarySpeedSquared) return 0;
  return Math.max(0, Math.min(duration, -(x * vx + y * vy) / speedSquared));
}

/** Separation of two ordered closed intervals. Touching is zero. */
export function axisGap(minA: number, maxA: number, minB: number, maxB: number): number {
  return Math.max(0, minA - maxB, minB - maxA);
}
