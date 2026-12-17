import mongoose from "mongoose";
import catchAsync from "../../middlewares/catchAsync.js";
import AppError from "../../errors/AppError.js";
import httpStateText from "../../utils/httpStateText.js";
import Notification from "./notifications.model.js";

const mine = (req) => ({ user: req.currentUser.id });

const list = catchAsync(async (req, res) => {
  const notifications = await Notification.find(mine(req)).sort({ createdAt: -1 }).limit(200);
  res.json({ status: httpStateText[200], data: { notifications } });
});

const markAllRead = catchAsync(async (req, res) => {
  await Notification.updateMany({ ...mine(req), isRead: false }, { $set: { isRead: true } });
  res.json({ status: httpStateText[200], data: null });
});

const withId = (handler) => catchAsync(async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) return next(AppError.create("Notification not found", 404, httpStateText[404]));
  return handler(req, res, next);
});

const markRead = withId(async (req, res, next) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, ...mine(req) }, { $set: { isRead: true } }, { new: true });
  if (!n) return next(AppError.create("Notification not found", 404, httpStateText[404]));
  res.json({ status: httpStateText[200], data: { notification: n } });
});

const remove = withId(async (req, res, next) => {
  const n = await Notification.findOneAndDelete({ _id: req.params.id, ...mine(req) });
  if (!n) return next(AppError.create("Notification not found", 404, httpStateText[404]));
  res.json({ status: httpStateText[200], data: null });
});

const removeAll = catchAsync(async (req, res) => {
  await Notification.deleteMany(mine(req));
  res.json({ status: httpStateText[200], data: null });
});

export { list, markAllRead, markRead, remove, removeAll };
