import api from "./client";

const data = (p) => p.then((r) => r.data.data);

// workspaces (public)
export const fetchWorkspaces = (params) => data(api.get("/workspaces", { params }));
export const fetchWorkspace = (slug) => data(api.get(`/workspaces/${encodeURIComponent(slug)}`));
export const fetchOffers = () => data(api.get("/workspaces/offers"));
export const fetchMenu = () => data(api.get("/workspaces/menu"));
// workspaces (signed in)
export const sendHostMessage = (slug, body) => data(api.post(`/workspaces/${encodeURIComponent(slug)}/messages`, body));
export const placeCafeOrder = (slug, body) => data(api.post(`/workspaces/${encodeURIComponent(slug)}/orders`, body));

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

// owner: manage own workspaces (the workspace id is its slug)
export const fetchMyWorkspaces = () => data(api.get("/workspaces/mine"));
export const fetchMyWorkspace = (id) => data(api.get(`/workspaces/mine/${encodeURIComponent(id)}`));
export const createWorkspace = (body) => data(api.post("/workspaces", body));
export const updateWorkspace = (id, body) => data(api.put(`/workspaces/mine/${encodeURIComponent(id)}`, body));
export const deleteWorkspace = (id) => data(api.delete(`/workspaces/mine/${encodeURIComponent(id)}`));
export const uploadWorkspacePhotos = (files) => {
  const fd = new FormData();
  for (const f of files) fd.append("photos", f);
  return data(api.post("/workspaces/mine/photos", fd));
};
