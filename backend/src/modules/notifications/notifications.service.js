import Notification from "./notifications.model.js";

// Never let a notification failure break the action that triggered it.
export const createNotification = async (userId, data) => {
  try {
    return await Notification.create({ user: userId, ...data });
  } catch (err) {
    console.log("notification create failed", err.message);
    return null;
  }
};
