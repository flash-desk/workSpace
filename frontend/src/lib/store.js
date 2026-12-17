// Server-backed state for notifications, bookings and the member plan.
// Data is loaded for the signed-in user; updates are applied locally first and the server
// is the source of truth (a failed call reloads from the server).
import { useEffect, useSyncExternalStore } from "react";
import { useAuth } from "../context/AuthContext";
import * as site from "../api/site";

const listeners = new Set();
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

let state = { userId: null, notifications: [], bookings: [], plan: { plan: "flex", billing: "monthly" } };
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l()); };
const snap = () => state;

const inflight = {};
const loadOnce = (key, fn) => {
  if (!inflight[key]) inflight[key] = fn().catch(() => {}).finally(() => { delete inflight[key]; });
  return inflight[key];
};

export const loadNotifications = () => loadOnce("n", async () => set({ notifications: (await site.fetchNotifications()).notifications }));
export const loadBookings = () => loadOnce("b", async () => set({ bookings: (await site.fetchMyBookings()).bookings }));
const loadPlan = () => loadOnce("p", async () => set({ plan: (await site.fetchMemberPlan()).memberPlan }));

// Loads (or clears) everything when the signed-in user changes. Mounted by every hook below; cheap and idempotent.
function useSession(load) {
  const { user } = useAuth();
  const id = user?._id ?? user?.id ?? null;
  useEffect(() => {
    if (state.userId !== id) set({ userId: id, notifications: [], bookings: [], plan: { plan: "flex", billing: "monthly" } });
    if (id) load();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
}

// ---------------- notifications ----------------
export const useNotifications = () => {
  useSession(loadNotifications);
  return useSyncExternalStore(subscribe, snap, snap).notifications;
};
export const unreadCount = (list) => list.filter((n) => !n.isRead).length;

const optimistic = (apply, call) => {
  apply();
  return call().catch(() => loadNotifications());
};

export const notifyActions = {
  markAllRead: () => optimistic(() => set({ notifications: state.notifications.map((n) => ({ ...n, isRead: true })) }), site.markAllNotificationsRead),
  deleteAll: () => optimistic(() => set({ notifications: [] }), site.deleteAllNotifications),
  remove: (id) => optimistic(() => set({ notifications: state.notifications.filter((n) => n.id !== id) }), () => site.deleteNotification(id)),
  markRead: (id) => optimistic(() => set({ notifications: state.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)) }), () => site.markNotificationRead(id)),
};

export const timeAgo = (n) => {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(n.createdAt)) / 60000));
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min${m === 1 ? "" : "s"} ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} hour${h === 1 ? "" : "s"} ago` : `${Math.round(h / 24)} days ago`;
};

// ---------------- bookings ----------------
export const useBookings = () => {
  useSession(loadBookings);
  return useSyncExternalStore(subscribe, snap, snap).bookings;
};

export const bookingActions = {
  // Throws on validation/conflict errors so the page can show the server's message.
  create: async (payload) => {
    const { booking } = await site.createBooking(payload);
    set({ bookings: [booking, ...state.bookings] });
    loadNotifications(); // the server added a notification
    return booking;
  },
  cancel: async (id) => {
    const { booking } = await site.cancelBookingApi(id);
    set({ bookings: state.bookings.map((b) => (b.id === id ? booking : b)) });
    loadNotifications();
    return booking;
  },
};

// ---------------- member plan ----------------
export const useMemberPlan = () => {
  useSession(loadPlan);
  return useSyncExternalStore(subscribe, snap, snap).plan;
};
export const setMemberPlan = (patch) => {
  const before = state.plan;
  set({ plan: { ...before, ...patch } });
  return site.saveMemberPlan(patch).catch(() => { set({ plan: before }); throw new Error("Could not save your plan."); });
};
