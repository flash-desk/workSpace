// What an owner does with their own workspaces: list, create, read, update, delete, upload photos.
import catchAsync from "../../middlewares/catchAsync.js";
import AppError from "../../errors/AppError.js";
import httpStateText from "../../utils/httpStateText.js";
import { saveImage, deleteImage } from "../../integrations/fileStorage.service.js";
import User from "../users/users.model.js";
import Booking from "../bookings/bookings.model.js";
import { Workspace, SpaceType, Message, Order } from "./workspaces.model.js";

const ACTIVE = ["confirmed", "pending"];
const ADMIN_ROLES = ["admin", "super_admin"];
const fail = (msg, code = 422) => AppError.create(msg, code, httpStateText[code]);
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" }); // YYYY-MM-DD

const slugify = (name) => name.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 50) || "workspace";
const uniqueSlug = async (name) => {
  const base = slugify(name);
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (!(await Workspace.exists({ slug }))) return slug;
  }
};

// Uploaded photos live under /uploads/<key>; demo photos under /assets and external links are not ours to delete.
const uploadKey = (url) => (typeof url === "string" && url.includes("/uploads/") ? url.split("/uploads/")[1] : null);
const dropFiles = (urls) => Promise.all(urls.map((u) => deleteImage(uploadKey(u))));

// Finds a workspace the caller may manage (the owner, or an admin).
const loadManaged = async (id, user) => {
  const w = await Workspace.findOne({ slug: id });
  if (!w || (String(w.owner) !== user.id && !ADMIN_ROLES.includes(user.role))) throw fail("Workspace not found", 404);
  return w;
};

const upcomingFor = (spaceTypeIds) =>
  Booking.countDocuments({ spaceType: { $in: spaceTypeIds }, status: { $in: ACTIVE }, date: { $gte: today() } });

const withTypes = async (w) => {
  const spaceTypes = await SpaceType.find({ workspace: w._id }).sort({ _id: 1 });
  return { ...w.toJSON(), spaceTypes: spaceTypes.map((s) => s.toJSON()) };
};

const fields = (b) => ({
  name: b.name, description: b.description, status: b.status, opensAt: b.opensAt, closesAt: b.closesAt,
  neighborhood: b.neighborhood, address: `${b.address}`, location: b.location, amenities: [...new Set(b.amenities)],
  photos: b.photos, autoApprove: b.autoApprove,
  mapsLink: b.mapsLink || `https://www.google.com/maps/search/?api=1&query=${b.location.lat},${b.location.lng}`,
});

export const listMine = catchAsync(async (req, res) => {
  const filter = ADMIN_ROLES.includes(req.currentUser.role) ? {} : { owner: req.currentUser.id };
  const workspaces = await Workspace.find(filter).sort({ createdAt: -1 });
  const types = await SpaceType.find({ workspace: { $in: workspaces.map((w) => w._id) } });
  const out = [];
  for (const w of workspaces) {
    const own = types.filter((t) => String(t.workspace) === String(w._id));
    out.push({ ...w.toJSON(), spaceTypes: own.map((t) => t.toJSON()), upcomingBookings: own.length ? await upcomingFor(own.map((t) => t._id)) : 0 });
  }
  res.json({ status: httpStateText[200], data: { workspaces: out } });
});

export const getMine = catchAsync(async (req, res) => {
  const w = await loadManaged(req.params.id, req.currentUser);
  res.json({ status: httpStateText[200], data: { workspace: await withTypes(w) } });
});

export const createWorkspace = catchAsync(async (req, res) => {
  const b = req.body;
  const me = await User.findById(req.currentUser.id).select("firstName lastName");
  const workspace = await Workspace.create({
    ...fields(b), slug: await uniqueSlug(b.name), owner: req.currentUser.id, host: me ? `${me.firstName} ${me.lastName}` : undefined,
    city: "Alexandria", rating: undefined, reviewCount: 0,
  });
  try {
    await SpaceType.insertMany(b.spaceTypes.map(({ id, ...t }) => ({ ...t, workspace: workspace._id })));
  } catch (err) {
    await Workspace.deleteOne({ _id: workspace._id }); // no half-created workspace
    throw err;
  }
  res.status(201).json({ status: httpStateText[201], data: { workspace: await withTypes(workspace) } });
});

export const updateWorkspace = catchAsync(async (req, res) => {
  const w = await loadManaged(req.params.id, req.currentUser);
  const b = req.body;
  const existing = await SpaceType.find({ workspace: w._id });
  const byId = new Map(existing.map((t) => [String(t._id), t]));

  for (const t of b.spaceTypes) if (t.id && !byId.has(t.id)) throw fail("space type does not belong to this workspace");
  const keep = new Set(b.spaceTypes.filter((t) => t.id).map((t) => t.id));
  const removed = existing.filter((t) => !keep.has(String(t._id)));
  if (removed.length) {
    const n = await upcomingFor(removed.map((t) => t._id));
    if (n) throw fail(`Can't remove a space type that has ${n} upcoming booking${n === 1 ? "" : "s"}.`, 409);
  }

  const oldPhotos = w.photos;
  w.set(fields(b));
  await w.save();

  for (const t of b.spaceTypes) {
    const { id, ...data } = t;
    if (id) await SpaceType.updateOne({ _id: id }, { $set: data });
    else await SpaceType.create({ ...data, workspace: w._id });
  }
  if (removed.length) {
    const ids = removed.map((t) => t._id);
    await Booking.deleteMany({ spaceType: { $in: ids } }); // only past / canceled ones are left
    await SpaceType.deleteMany({ _id: { $in: ids } });
  }
  await dropFiles(oldPhotos.filter((u) => !b.photos.includes(u))); // photos the owner removed
  res.json({ status: httpStateText[200], data: { workspace: await withTypes(w) } });
});

export const deleteWorkspace = catchAsync(async (req, res) => {
  const w = await loadManaged(req.params.id, req.currentUser);
  const types = await SpaceType.find({ workspace: w._id });
  const ids = types.map((t) => t._id);
  const n = ids.length ? await upcomingFor(ids) : 0;
  if (n) throw fail(`This workspace has ${n} upcoming booking${n === 1 ? "" : "s"}. Cancel them first, or save it as a draft to hide it.`, 409);

  await Booking.deleteMany({ spaceType: { $in: ids } }); // history of a workspace that no longer exists
  await Promise.all([Message.deleteMany({ workspace: w._id }), Order.deleteMany({ workspace: w._id }), SpaceType.deleteMany({ workspace: w._id })]);
  await dropFiles(w.photos);
  await w.deleteOne();
  res.json({ status: httpStateText[200], data: null });
});

// Uploads images now; the form puts the returned urls in `photos` when it saves.
export const uploadPhotos = catchAsync(async (req, res) => {
  const files = req.files ?? [];
  if (!files.length) throw fail("Choose at least one image");
  const urls = [];
  try {
    for (const f of files) urls.push((await saveImage(f.buffer, "workspaces")).url);
  } catch (err) {
    await dropFiles(urls);
    throw err;
  }
  res.status(201).json({ status: httpStateText[201], data: { urls } });
});
