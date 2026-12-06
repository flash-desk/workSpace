// Tiny localStorage-backed store for notifications and bookings.
// No backend endpoints exist yet, so this is demo state for the current browser only.
import { useSyncExternalStore } from "react";

const listeners = new Set();
const cache = {};

const read = (key, fallback) => {
  if (!(key in cache)) {
    try {
      const raw = localStorage.getItem(key);
      cache[key] = raw ? JSON.parse(raw) : fallback();
    } catch {
      cache[key] = fallback();
    }
  }
  return cache[key];
};

const write = (key, value) => {
  cache[key] = value;
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable: stays in memory */ }
  listeners.forEach((l) => l());
};

const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

// ---------------- notifications ----------------
const NKEY = "fd.notifications.v1";

const SEED = [
  { id: "s1", kind: "booking", tone: "green", icon: "bi-check-circle", unread: true, highlight: true, when: "15 mins ago",
    title: "Your booking is confirmed: The Desk Hub",
    body: "Your Workspace Booking (#FD-8492-ALEX) for Thu, Oct 24 from 09:00 AM – 01:00 PM in Smouha, Alexandria is confirmed. Your Fast-Track QR pass is active.",
    actions: [{ label: "View Pass & QR", to: "/bookings", primary: true, icon: "bi-qr-code-scan" }, { label: "Order Café & Snacks", to: "/spaces/main-floor-flex-desk?menu=1", icon: "bi-cup-hot", ghost: true }] },
  { id: "s2", kind: "booking", tone: "yellow", icon: "bi-bell", unread: true, when: "1 hour ago",
    title: "Reminder: Your booking starts in 3 hours",
    body: "Stanley Waterfront · Dedicated Quiet FlexPod check-in opens today at 2:00 PM. Present your Fast-Track QR at the 4th floor reception desk.",
    actions: [{ label: "View Pass & QR", to: "/bookings", icon: "bi-qr-code-scan", outline: true }, { label: "Directions", to: "/spaces/aura-terrace-desk?directions=1", icon: "bi-cursor", ghost: true }] },
  { id: "s3", kind: "booking", tone: "sand", icon: "bi-bell-slash", unread: true, when: "45 mins ago",
    title: "Your session has ended: Kafr Abdo Garden Room",
    body: "Your 4-Person Meeting Room session ended at 6:00 PM (450 EGP). Thank you for working with FlashDesk — your session receipt is ready.",
    actions: [{ label: "View Receipt", to: "/bookings", icon: "bi-receipt", outline: true }, { label: "Book Again", to: "/spaces/garden-boardroom", ghost: true, arrow: true }] },
  { id: "s4", kind: "feedback", tone: "navy", icon: "bi-star-fill", unread: true, when: "2 hours ago",
    title: "How was your latest session at The Desk Hub?",
    body: "Your session in Smouha ended 2 hours ago. Leave feedback on your latest booking within 14 days to earn FlashDesk member points.",
    actions: [{ label: "Leave Feedback", to: "/spaces/main-floor-flex-desk", pillOutline: true, arrow: true }, { label: "Dismiss", dismiss: true, ghost: true }] },
  { id: "s5", kind: "booking", tone: "sand", icon: "bi-clipboard-check", unread: true, when: "5 hours ago",
    title: "Booking request sent: Raml Station Suite",
    body: "You requested a Dedicated Quiet FlexPod (240 EGP) for Fri, Oct 25. Host Karim Al-Sayed will review and confirm shortly.",
    actions: [{ label: "View Request", to: "/bookings", soft: true, arrow: true }, { label: "Cancel Request", cancel: true, danger: true }] },
  { id: "s6", kind: "reward", tone: "navy", icon: "bi-award", when: "Yesterday, 18:30",
    title: "You earned 45 points for Stanley Waterfront Review",
    body: "Thanks for your review. Your points have been added — apply them toward your Flex Explorer pass or café orders.",
    actions: [{ label: "View Plans", to: "/plans", soft: true, external: true }] },
  { id: "s7", kind: "booking", tone: "red", icon: "bi-calendar-x", when: "2 days ago",
    title: "Booking canceled: The Desk Hub",
    body: "You canceled your Workspace Booking for Tue, Oct 22. A full 180 EGP refund has been issued to your original payment method.",
    actions: [{ label: "Book Another Space", to: "/explore", outline: true, arrow: true }] },
];

const getN = () => read(NKEY, () => SEED);
export const useNotifications = () => useSyncExternalStore(subscribe, getN, getN);
export const unreadCount = (list) => list.filter((n) => n.unread).length;

export const notifyActions = {
  markAllRead: () => write(NKEY, getN().map((n) => ({ ...n, unread: false }))),
  deleteAll: () => write(NKEY, []),
  remove: (id) => write(NKEY, getN().filter((n) => n.id !== id)),
  markRead: (id) => write(NKEY, getN().map((n) => (n.id === id ? { ...n, unread: false } : n))),
  reset: () => write(NKEY, SEED),
  add: (n) => write(NKEY, [{ id: `n${Date.now()}`, unread: true, at: Date.now(), ...n }, ...getN()]),
};

export const timeAgo = (n) => {
  if (!n.at) return n.when;
  const m = Math.max(0, Math.round((Date.now() - n.at) / 60000));
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min${m === 1 ? "" : "s"} ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} hour${h === 1 ? "" : "s"} ago` : `${Math.round(h / 24)} days ago`;
};

// ---------------- bookings (demo) ----------------
const BKEY = "fd.bookings.v1";
const getB = () => read(BKEY, () => []);
export const useBookings = () => useSyncExternalStore(subscribe, getB, getB);
export const bookingActions = {
  add: (b) => write(BKEY, [b, ...getB()]),
  update: (id, patch) => write(BKEY, getB().map((b) => (b.id === id ? { ...b, ...patch } : b))),
  remove: (id) => write(BKEY, getB().filter((b) => b.id !== id)),
};

// ---------------- member plan (demo) ----------------
const PKEY = "fd.memberPlan.v1";
const getP = () => read(PKEY, () => ({ plan: "flex", billing: "monthly" }));
export const useMemberPlan = () => useSyncExternalStore(subscribe, getP, getP);
export const setMemberPlan = (patch) => write(PKEY, { ...getP(), ...patch });
