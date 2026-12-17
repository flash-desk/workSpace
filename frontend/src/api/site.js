import api from "./client";

const data = (p) => p.then((r) => r.data.data);

// spaces (public)
export const fetchVenues = (params) => data(api.get("/spaces/venues", { params }));
export const fetchSpace = (slug) => data(api.get(`/spaces/${encodeURIComponent(slug)}`));
export const fetchOffers = () => data(api.get("/spaces/offers"));
export const fetchMenu = () => data(api.get("/spaces/menu"));
// spaces (signed in)
export const sendHostMessage = (slug, body) => data(api.post(`/spaces/${encodeURIComponent(slug)}/messages`, body));
export const placeCafeOrder = (slug, body) => data(api.post(`/spaces/${encodeURIComponent(slug)}/orders`, body));

export const createBooking = (body) => data(api.post("/bookings", body));
export const fetchMyBookings = () => data(api.get("/bookings/me"));
export const cancelBookingApi = (id) => data(api.patch(`/bookings/${id}/cancel`));

export const fetchNotifications = () => data(api.get("/notifications"));
export const markNotificationRead = (id) => data(api.patch(`/notifications/${id}/read`));
export const markAllNotificationsRead = () => data(api.patch("/notifications/read-all"));
export const deleteNotification = (id) => data(api.delete(`/notifications/${id}`));
export const deleteAllNotifications = () => data(api.delete("/notifications"));

export const fetchMemberPlan = () => data(api.get("/plans/me"));
export const saveMemberPlan = (patch) => data(api.put("/plans/me", patch));
