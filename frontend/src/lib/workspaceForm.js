// Form state <-> API body for the owner's "Add / Edit workspace" form.
import { TYPE_OPTIONS } from "./exploreData";

export const blankType = () => ({ name: "", type: TYPE_OPTIONS[0], capacity: "1", quantity: "1", hourlyPrice: "", dayPassPrice: "" });

export const blankForm = () => ({
  name: "", description: "", status: "published", opensAt: 8, closesAt: 22,
  neighborhood: "", address: "", mapsLink: "", lat: "", lng: "",
  amenities: [], photos: [], autoApprove: true, spaceTypes: [blankType()],
});

export const toForm = (w) => ({
  name: w.name, description: w.description ?? "", status: w.status, opensAt: w.opensAt, closesAt: w.closesAt,
  neighborhood: w.neighborhood ?? "", address: (w.address ?? "").replace(/, Alexandria$/, ""), mapsLink: w.mapsLink ?? "",
  lat: String(w.location?.lat ?? ""), lng: String(w.location?.lng ?? ""),
  amenities: w.amenities ?? [], photos: w.photos ?? [], autoApprove: w.autoApprove,
  spaceTypes: w.spaceTypes.map((t) => ({ id: t.id, name: t.name, type: t.type, capacity: String(t.capacity), quantity: String(t.quantity), hourlyPrice: String(t.hourlyPrice), dayPassPrice: String(t.dayPassPrice) })),
});

// Same rules as the backend (it checks again). Returns { errors, body }.
export function formToBody(f) {
  const errors = {};
  const num = (v) => (String(v).trim() === "" ? NaN : Number(v));
  if (f.name.trim().length < 2) errors.name = "Enter the workspace name";
  if (!f.neighborhood) errors.neighborhood = "Choose a neighborhood";
  if (f.address.trim().length < 3) errors.address = "Enter the street address";
  if (f.closesAt <= f.opensAt) errors.hours = "Closing time must be after opening time";
  if (f.mapsLink.trim() && !/^https?:\/\/\S+$/i.test(f.mapsLink.trim())) errors.mapsLink = "Paste a full link starting with https://";
  const lat = num(f.lat), lng = num(f.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) errors.location = "Pick the location on the map (or type the latitude and longitude)";
  if (f.status === "published" && f.photos.length === 0) errors.photos = "Add at least one photo to publish (or save it as a draft)";

  const names = new Set();
  const spaceTypes = f.spaceTypes.map((t, i) => {
    const e = {};
    const capacity = num(t.capacity), quantity = num(t.quantity), hourlyPrice = num(t.hourlyPrice), dayPassPrice = num(t.dayPassPrice);
    if (t.name.trim().length < 2) e.name = "Required";
    else if (names.has(t.name.trim().toLowerCase())) e.name = "Same name as another space type";
    names.add(t.name.trim().toLowerCase());
    if (!Number.isInteger(capacity) || capacity < 1) e.capacity = "1 or more";
    if (!Number.isInteger(quantity) || quantity < 1) e.quantity = "1 or more";
    if (!Number.isFinite(hourlyPrice) || hourlyPrice < 0) e.hourlyPrice = "Enter a price";
    if (!Number.isFinite(dayPassPrice) || dayPassPrice < 0) e.dayPassPrice = "Enter a price";
    if (Object.keys(e).length) errors[`type${i}`] = e;
    return { ...(t.id ? { id: t.id } : {}), name: t.name.trim(), type: t.type, capacity, quantity, hourlyPrice, dayPassPrice };
  });

  const body = {
    name: f.name.trim(), description: f.description.trim(), status: f.status, opensAt: f.opensAt, closesAt: f.closesAt,
    neighborhood: f.neighborhood, address: f.address.trim(), mapsLink: f.mapsLink.trim(), location: { lat, lng },
    amenities: f.amenities, photos: f.photos, autoApprove: f.autoApprove, spaceTypes,
  };
  return { errors, body };
}
