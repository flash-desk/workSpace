// Constants and editorial placeholder content for Explore / space detail.
// Venues, spaces, offers, bookings and menu come from the API; nothing about them lives here.

export const TYPE_OPTIONS = ["Hot Desk", "Coworking", "Meeting Room", "Private Office"]; // = SPACE_TYPES in the backend
export const AMENITY_OPTIONS = ["Coffee", "Sea Terrace", "Dual Displays", "Wi-Fi", "Printing"]; // filterable subset

// How each venue amenity is drawn on the detail page
export const AMENITY_INFO = {
  "Wi-Fi": { icon: "bi-wifi", text: "High-speed fiber" },
  Coffee: { icon: "bi-cup-hot", text: "Specialty coffee" },
  AC: { icon: "bi-snow", text: "Climate control" },
  "Power Outlets": { icon: "bi-plug", text: "At every desk" },
  Printing: { icon: "bi-printer", text: "Print & scan" },
  "Dual Displays": { icon: "bi-display", text: "Dual monitors" },
  "Sea Terrace": { icon: "bi-water", text: "Waterfront seating" },
};
export const AREA_OPTIONS = ["All Alexandria", "Smouha", "Kafr Abdo", "Gleem", "Roushdy", "Miami", "Stanley"];
export const PRICE_BOUNDS = { min: 0, max: 1000 };

// Category cards on Home -> filter type on Explore
export const CATEGORY_TO_TYPE = {
  "Coworking Spaces": "Coworking",
  "Study Spaces": "Hot Desk",
  "Meeting Rooms": "Meeting Room",
  "Private Offices": "Private Office",
};

// "Workspaces near you": distance/opening text is placeholder (no live location or occupancy yet). Everything else comes from the venue.
export const NEARBY = [
  { venue: "desk-hub", distance: "300m walking", open: "Open now until 11:00 PM", match: 98 },
  { venue: "flux", distance: "1.2 km away", open: "Open now until 12:00 AM", match: 95 },
  { venue: "pivot", distance: "2.1 km away", open: "Open 24/7 with Smart Pass", match: 91 },
  { venue: "aura", distance: "3.4 km away", open: "Open now until 11:30 PM", match: 88 },
];

export const REVIEWS = [
  { initials: "TE", name: "Tarek El-Mansoury", role: "Senior Cloud Architect", booked: "Dedicated FlexPod", visited: "Oct 2026", text: "Needed a rock-solid connection for a 6-hour DevOps migration to AWS with a European client. The symmetrical fiber never budged, latency was 42ms to Frankfurt, and the Herman Miller chair kept my back entirely pain-free. Staff brought single-origin pour-overs right when I hit a 3 PM slump." },
  { initials: "NS", name: "Nourhan Selim", role: "Design Lead", booked: "Team Meeting Room", visited: "Oct 2026", tone: "yellow", text: "Our team gathered from Cairo and Alex for a design sprint. The 4K Jabra boardroom system was effortless — just one USB-C plug and our remote members were on the big screen crystal clear. Sound isolation between the room and the common lounge is phenomenal." },
];

export const MENU_ITEM_ICON = { "Specialty Coffee": "bi-cup-hot", "Cold & Matcha": "bi-cup-straw", "Bakery & Bites": "bi-basket" };

export const TRANSIT = [
  { icon: "bi-bus-front", name: "Sidi Gaber Station", text: "4 min walk (320 m)" },
  { icon: "bi-tree", name: "Smouha Sporting Club", text: "2 min walk (150 m)" },
  { icon: "bi-train-lightrail-front", name: "Tram Line 1", text: "3 min walk (240 m)" },
];

// ---- helpers shared by pages ------------------------------------------------
export const fmtEGP = (n) => Number(n).toLocaleString("en-US");

export const fmtDate = (d) => d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });

export const toISODate = (d) => {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const hourLabel = (h) => {
  const hh = Math.floor(h), mm = h % 1 ? "30" : "00";
  const ap = hh >= 12 && hh < 24 ? "PM" : "AM";
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${String(h12).padStart(2, "0")}:${mm} ${ap}`;
};

export const mapsLink = ({ lat, lng }) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

// Position of a venue on the illustrated map (a % of the map box), from its real coordinates.
const MAP = { north: 31.25, south: 31.2, west: 29.93, east: 29.96 };
export const pinPosition = ({ lat, lng }) => ({
  x: Math.min(94, Math.max(6, ((lng - MAP.west) / (MAP.east - MAP.west)) * 100)),
  y: Math.min(90, Math.max(10, ((MAP.north - lat) / (MAP.north - MAP.south)) * 100)),
});

// "Fri, Dec 18 · 09:00 AM" from a booking's date + start hour
export const arrivalText = (isoDate, startHour) => {
  const d = new Date(`${isoDate}T00:00:00`);
  return `${d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} · ${hourLabel(startHour)}`;
};
