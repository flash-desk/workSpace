// PLACEHOLDER DATA for Explore / space detail. There is no spaces or bookings API yet,
// so everything here is static. When the API exists, replace these exports with fetches
// that return the same shapes and the pages won't need to change.

export const TYPE_OPTIONS = ["Hot Desk", "Coworking", "Meeting Room", "Private Office", "Podcast Studio"];
export const AMENITY_OPTIONS = ["Coffee", "Sea Terrace", "Dual Displays", "Wi-Fi", "Printing"];
export const AREA_OPTIONS = ["All Alexandria", "Smouha", "Kafr Abdo", "Gleem", "Roushdy", "Miami", "Stanley"];
export const PRICE_BOUNDS = { min: 0, max: 1000 };

// Category cards on Home -> filter type on Explore
export const CATEGORY_TO_TYPE = {
  "Coworking Spaces": "Coworking",
  "Study Spaces": "Hot Desk",
  "Meeting Rooms": "Meeting Room",
  "Private Offices": "Private Office",
};

// Venues (what the cards in "Recommended" show). `unit` = the bookable space the card opens.
export const VENUES = [
  { id: "desk-hub", unit: "main-floor-flex-desk", name: "The Desk Hub", address: "14 Albert Al Awal, Smouha", area: "Smouha", google: "4.8", checkins: "4.8 (38 check-ins)", chips: ["Hot Desks", "Quiet FlexPods", "Meeting Rooms"], types: ["Hot Desk", "Coworking", "Meeting Room"], amenities: ["Coffee", "Wi-Fi", "Printing"], from: 180, photo: "/assets/home/space-1.jpg", pin: { x: 47, y: 60 } },
  { id: "flux", unit: "flux-courtyard-desk", name: "Flux Co-working Space", address: "Abdel Qader Ragab St, Kafr Abdo", area: "Kafr Abdo", google: "4.8", checkins: "4.9 (42 check-ins)", chips: ["Hot Desks", "Garden Rooms"], types: ["Hot Desk", "Coworking"], amenities: ["Coffee", "Wi-Fi"], from: 110, photo: "/assets/home/space-2.jpg", pin: { x: 74, y: 56 } },
  { id: "pivot", unit: "pivot-smart-desk", name: "Pivot Co-working Space", address: "Fawzy Moaz St., Green Plaza District", area: "Smouha", google: "4.7", checkins: "4.8 (56 check-ins)", chips: ["Hot Desks", "Private Suites", "Boardrooms"], types: ["Hot Desk", "Coworking", "Private Office", "Meeting Room"], amenities: ["Dual Displays", "Printing", "Wi-Fi"], from: 195, photo: "/assets/home/space-3.jpg", pin: { x: 40, y: 82 } },
  { id: "aura", unit: "aura-terrace-desk", name: "Aura Co-working Space", address: "Corniche Blvd, Stanley Bridge", area: "Stanley", google: "4.6", checkins: "4.7 (26 check-ins)", chips: ["Hot Desks", "Meeting Rooms", "Studio Pods"], types: ["Hot Desk", "Coworking", "Meeting Room", "Podcast Studio"], amenities: ["Sea Terrace", "Coffee", "Wi-Fi"], from: 210, photo: "/assets/home/space-4.jpg", pin: { x: 84, y: 30 } },
];

export const venueById = (id) => VENUES.find((v) => v.id === id);

export const OFFERS = [
  { id: "o1", unit: "sea-view-hot-desk", badge: "20% Off Pass", kind: "Hot Desk", name: "Sea-View Hot Desk", place: "The Lighthouse Loft · Stanley", google: "4.9", feature: { icon: "bi-wifi", text: "10 Gbps Wi-Fi" }, label: "Offer rate", price: 160, per: "day", photo: "/assets/explore/offer-1.jpg" },
  { id: "o2", unit: "quiet-focus-flexpod", badge: "Free Espresso", kind: "Quiet FlexPod", name: "Quiet Focus FlexPod", place: "Stanley Bay Hub · Stanley", google: "4.7", feature: { icon: "bi-headphones", text: "-32 dB Acoustic" }, label: "Offer rate", price: 190, per: "day", photo: "/assets/explore/offer-2.jpg" },
  { id: "o3", unit: "garden-boardroom", badge: "2-for-1 Hour", kind: "Meeting Room", name: "Garden Boardroom (8p)", place: "Kafr Abdo Atelier · Kafr Abdo", google: "4.8", feature: { icon: "bi-display", text: "4K Display" }, label: "Offer rate", price: 480, per: "hr", photo: "/assets/explore/offer-3.jpg" },
  { id: "o4", unit: "private-suite-4", badge: "15% Off Week", kind: "Private Suite", name: "4-Person Private Suite", place: "Smouha Tech Bay · Smouha", google: "4.6", feature: { icon: "bi-lock", text: "4 Desks · Keycard" }, label: "Offer rate", price: 720, per: "day", photo: "/assets/explore/offer-4.jpg" },
];

export const NEARBY = [
  { id: "n1", venue: "desk-hub", distance: "300m walking", open: "Open now until 11:00 PM", name: "The Desk Hub", line: "Smouha, Alexandria · 3 space types available", chips: ["Hot Desks (12)", "Quiet FlexPods (4)", "Meeting Room (2)"], from: 180, match: 98, photo: "/assets/home/space-1.jpg", pin: { x: 47, y: 60, price: 180 }, coords: [31.2156, 29.9422] },
  { id: "n2", venue: "flux", distance: "1.2 km away", open: "Open now until 12:00 AM", name: "Flux Coworking Space", line: "Kafr Abdou · Courtyard desks & garden study rooms", chips: ["Hot Desks (8)", "Garden Rooms (3)", "Study Lounge"], from: 140, match: 95, photo: "/assets/home/space-2.jpg", pin: { x: 76, y: 52, price: 140 }, coords: [31.2381, 29.9548] },
  { id: "n3", venue: "pivot", distance: "2.1 km away", open: "Open 24/7 with Smart Pass", name: "Pivot Coworking Space", line: "Smouha Business Corridor · 24/7 keycard access", chips: ["Hot Desks (16)", "Private Suites (4)", "Boardroom (1)"], from: 110, match: 91, photo: "/assets/home/space-3.jpg", pin: { x: 40, y: 82, price: 110 }, coords: [31.2118, 29.9412] },
  { id: "n4", venue: "aura", distance: "3.4 km away", open: "Open now until 11:30 PM", name: "Aura Coworking Space", line: "Corniche Coastline · Waterfront terrace & studio pods", chips: ["Hot Desks (10)", "Meeting Rooms (2)", "Studio Pods (2)"], from: 210, match: 89, photo: "/assets/home/space-4.jpg", pin: { x: 84, y: 28, price: 210 }, coords: [31.2330, 29.9490] },
];

export const TOP_RATED = [
  { rank: 1, venue: "desk-hub", name: "Icons Co-working Space", area: "Sidi Gaber", blurb: "Outstanding noise management, ergonomic chairs, and high reliability fiber fallback lines.", google: "4.9", reviews: 227, score: "4.8", checkins: 38, price: 180 },
  { rank: 2, venue: "flux", name: "Flux Coworking Space", area: "Kafr Abdo", blurb: "Highest rated atmosphere in East Alexandria. Peaceful garden breakouts and specialty café bar.", google: "4.8", reviews: 184, score: "4.9", checkins: 42, price: 140 },
  { rank: 3, venue: "pivot", name: "Pivot Coworking Space", area: "Smouha", blurb: "Top value for software engineers and remote squads. High uptime dual power redundancy.", google: "4.7", reviews: 312, score: "4.8", checkins: 56, price: 110 },
];

// Bookable spaces (the detail page). approval: "instant" | "manual" (host must accept).
// perGuest: price multiplies by number of guests (desks) vs. flat (rooms).
const DESK_HUB = { name: "The Desk Hub", address: "14 Albert Al Awal, Smouha", area: "Smouha", rating: "4.8", reviews: 120, spaces: 12, photo: "/assets/home/space-1.jpg" };
const baseGallery = ["/assets/explore/detail-1.jpg", "/assets/explore/detail-2.jpg", "/assets/explore/detail-3.jpg"];
const baseAmenities = [
  { icon: "bi-wifi", title: "Wi-Fi", text: "10 Gbps Fiber" },
  { icon: "bi-cup-hot", title: "Coffee", text: "Unlimited Roast" },
  { icon: "bi-snow", title: "AC", text: "Climate Control" },
  { icon: "bi-people", title: "Meeting Rooms", text: "4–12 Guests" },
  { icon: "bi-plug", title: "Power Outlets", text: "At Every Desk" },
];

const unit = (o) => ({ perGuest: true, approval: "instant", gallery: baseGallery, main: "/assets/explore/detail-main.jpg", amenities: baseAmenities, host: { name: "Karim Al-Sayed", initials: "KA", role: "Community Host & Founder", response: "100% response rate", avg: "6 mins" }, hours: { open: 8, close: 22, text: "Sun – Thu: 08:00 AM – 10:00 PM · Fri – Sat: 10:00 AM – 08:00 PM" }, access: "24/7 keycard for members", venue: DESK_HUB, coords: [31.2156, 29.9422], addressLine: "14 Fawzi Moaz St, Smouha, Alexandria", ...o });

export const UNITS = {
  "main-floor-flex-desk": unit({ id: "main-floor-flex-desk", name: "Main Floor Flex Desk", kind: "Hot Desk · 3rd Floor", rating: "4.8", reviews: 120, hourly: 45, half: 110, full: 180, desc: "Drop-in ergonomic hot desk on the 3rd-floor architectural hall of The Desk Hub. Includes universal power and USB-C at every seat, dual 10 Gbps fiber, and direct access to the specialty coffee bar and quiet lounge." }),
  "flux-courtyard-desk": unit({ id: "flux-courtyard-desk", name: "Courtyard Hot Desk", kind: "Hot Desk · Ground Floor", hourly: 35, half: 90, full: 140, venue: { name: "Flux Co-working Space", address: "Abdel Qader Ragab St, Kafr Abdo", area: "Kafr Abdo", rating: "4.8", reviews: 184, spaces: 8, photo: "/assets/home/space-2.jpg" }, coords: [31.2381, 29.9548], addressLine: "Abdel Qader Ragab St, Kafr Abdo, Alexandria", rating: "4.8", reviews: 184, desc: "Open desk in the garden courtyard at Flux, with shaded seating, fast Wi-Fi and a specialty café bar a few steps away." }),
  "pivot-smart-desk": unit({ id: "pivot-smart-desk", name: "Smart Pass Hot Desk", kind: "Hot Desk · 2nd Floor", hourly: 28, half: 70, full: 110, venue: { name: "Pivot Co-working Space", address: "Fawzy Moaz St., Green Plaza District", area: "Smouha", rating: "4.7", reviews: 312, spaces: 16, photo: "/assets/home/space-3.jpg" }, coords: [31.2118, 29.9412], addressLine: "Fawzy Moaz St., Green Plaza District, Smouha", rating: "4.7", reviews: 312, desc: "Dual-power, dual-display desks with 24/7 smart-pass access. Built for engineering squads and remote teams." }),
  "aura-terrace-desk": unit({ id: "aura-terrace-desk", name: "Terrace Hot Desk", kind: "Hot Desk · Sea Terrace", hourly: 50, half: 120, full: 210, venue: { name: "Aura Co-working Space", address: "Corniche Blvd, Stanley Bridge", area: "Stanley", rating: "4.6", reviews: 26, spaces: 10, photo: "/assets/home/space-4.jpg" }, coords: [31.2330, 29.9490], addressLine: "Corniche Blvd, Stanley Bridge, Alexandria", rating: "4.6", reviews: 26, desc: "Waterfront terrace desks with Mediterranean views, studio pods nearby and a barista on the floor." }),
  "sea-view-hot-desk": unit({ id: "sea-view-hot-desk", name: "Sea-View Hot Desk", kind: "Hot Desk · Stanley", hourly: 30, half: 95, full: 160, venue: { name: "The Lighthouse Loft", address: "Stanley, Alexandria", area: "Stanley", rating: "4.9", reviews: 184, spaces: 6, photo: "/assets/explore/offer-1.jpg" }, coords: [31.2330, 29.9490], addressLine: "Stanley, Alexandria", rating: "4.9", reviews: 184, desc: "Window-line hot desks facing the Stanley waterfront, with 10 Gbps Wi-Fi. Currently 20% off the day pass." }),
  "quiet-focus-flexpod": unit({ id: "quiet-focus-flexpod", name: "Quiet Focus FlexPod", kind: "Quiet FlexPod · Stanley", hourly: 40, half: 120, full: 190, venue: { name: "Stanley Bay Hub", address: "Stanley, Alexandria", area: "Stanley", rating: "4.7", reviews: 96, spaces: 5, photo: "/assets/explore/offer-2.jpg" }, coords: [31.2330, 29.9490], addressLine: "Stanley Bay, Alexandria", rating: "4.7", reviews: 96, desc: "Sound-isolated single-seat pod rated at -32 dB. Includes a free espresso with every booking while the offer runs." }),
  "garden-boardroom": unit({ id: "garden-boardroom", name: "Garden Boardroom (8p)", kind: "Meeting Room · Garden Level", perGuest: false, approval: "manual", hourly: 480, half: 1600, full: 3000, venue: { name: "Kafr Abdo Atelier", address: "Kafr Abdo, Alexandria", area: "Kafr Abdo", rating: "4.8", reviews: 74, spaces: 4, photo: "/assets/explore/offer-3.jpg" }, coords: [31.2381, 29.9548], addressLine: "Kafr Abdo, Alexandria", rating: "4.8", reviews: 74, desc: "Eight-seat boardroom overlooking the garden with a 4K display and conferencing kit. The host reviews each request." }),
  "private-suite-4": unit({ id: "private-suite-4", name: "4-Person Private Suite", kind: "Private Suite · Smouha", perGuest: false, approval: "manual", hourly: 90, half: 380, full: 720, venue: { name: "Smouha Tech Bay", address: "Smouha, Alexandria", area: "Smouha", rating: "4.6", reviews: 58, spaces: 7, photo: "/assets/explore/offer-4.jpg" }, coords: [31.2118, 29.9412], addressLine: "Smouha, Alexandria", rating: "4.6", reviews: 58, desc: "Lockable suite with four desks and keycard access. The host reviews each request before your pass unlocks." }),
};

export const unitById = (id) => UNITS[id];

export const REVIEWS = [
  { initials: "TE", name: "Tarek El-Mansoury", role: "Senior Cloud Architect", booked: "Dedicated FlexPod", visited: "Oct 2026", text: "Needed a rock-solid connection for a 6-hour DevOps migration to AWS with a European client. The symmetrical fiber never budged, latency was 42ms to Frankfurt, and the Herman Miller chair kept my back entirely pain-free. Staff brought single-origin pour-overs right when I hit a 3 PM slump." },
  { initials: "NS", name: "Nourhan Selim", role: "Design Lead", booked: "Team Meeting Room", visited: "Oct 2026", tone: "yellow", text: "Our team gathered from Cairo and Alex for a design sprint. The 4K Jabra boardroom system was effortless — just one USB-C plug and our remote members were on the big screen crystal clear. Sound isolation between the room and the common lounge is phenomenal." },
];

export const PAST_VISITS = [
  { name: "Flux Coworking Space", meta: "Visited Sep 12, 2026 · Silent Focus Desk #12 · Host: Flux Studios", review: "Flawless soundproof booths and hyper-fast Wi-Fi.", price: 140, unit: "flux-courtyard-desk" },
  { name: "Pivot Coworking Space", meta: "Visited Aug 28, 2026 · Standup Boardroom & Flex Pass · Host: Pivot Collective", review: "Great natural daylight, slightly busy afternoon lounge.", price: 110, unit: "pivot-smart-desk" },
  { name: "Archway Design Studios", meta: "Visited Jul 14, 2026 · Dedicated Monitor Desk #04 · Host: Archway Urban", review: "Dell 4K monitors calibrated perfectly. Highly recommended.", price: 160, unit: "main-floor-flex-desk", photo: "/assets/home/space-1.jpg" },
];

export const MENU = [
  { cat: "Specialty Coffee", items: [
    { id: "v60", name: "Single-Origin V60", price: 75, desc: "Ethiopian Yirgacheffe, jasmine & bergamot." },
    { id: "spanish", name: "Spanish Iced Latte", price: 85, desc: "Double ristretto, chilled oat or dairy milk." },
    { id: "macchiato", name: "Espresso Macchiato", price: 55, desc: "Dark-chocolate roast with micro-foam." },
    { id: "cardamom", name: "Turkish Cardamom Coffee", price: 45, desc: "Simmered with green cardamom & water." },
  ] },
  { cat: "Cold & Matcha", items: [
    { id: "matcha", name: "Ceremonial Matcha", price: 95, desc: "Uji first-harvest matcha over oat milk." },
    { id: "lemonade", name: "Fresh Mint Lemonade", price: 50, desc: "Cold-pressed lemon, mint & sparkling water." },
  ] },
  { cat: "Bakery & Bites", items: [
    { id: "croissant", name: "Butter Croissant", price: 65, desc: "Warmed French-butter pastry with fig jam." },
    { id: "ciabatta", name: "Turkey Ciabatta", price: 120, desc: "Smoked turkey, aged gouda & arugula." },
    { id: "dates", name: "Dates & Oat Bites", price: 55, desc: "Siwa dates, roasted almond & rolled oats." },
  ] },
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

export const mapsLink = ([lat, lng]) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
