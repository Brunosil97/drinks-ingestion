/** Great-circle distance in metres. Mirrors the SQL trigger's Haversine. */
export function distanceMetres(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const inner =
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.cos(toRad(lng2) - toRad(lng1)) +
    Math.sin(toRad(lat1)) * Math.sin(toRad(lat2));
  // Clamp to [-1, 1] before acos to avoid NaN from float drift.
  const clamped = Math.min(1, Math.max(-1, inner));
  return R * Math.acos(clamped);
}
