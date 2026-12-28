const BASE = "https://routing.openstreetmap.de";
const PROFILES = { car: "routed-car/route/v1/driving", foot: "routed-foot/route/v1/foot" };

// Road route between two {lat, lng} points: { km, minutes, path }.
export async function fetchRoute(from, to, mode, signal) {
  const res = await fetch(`${BASE}/${PROFILES[mode]}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`, { signal });
  const r = (await res.json()).routes?.[0];
  if (!res.ok || !r) throw new Error("No route");
  return { km: r.distance / 1000, minutes: Math.max(1, Math.round(r.duration / 60)), path: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]) };
}

// Straight-line distance in km.
export function airKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export const fmtKm = (km) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`);
