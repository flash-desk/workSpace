import catchAsync from "../../middlewares/catchAsync.js";
import AppError from "../../errors/AppError.js";
import httpStateText from "../../utils/httpStateText.js";
import { Workspace, SpaceType, Message, Order } from "./workspaces.model.js";
import { createNotification } from "../notifications/notifications.service.js";
import MENU from "../../seed/menu.json" with { type: "json" };

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const notFound = (what) => AppError.create(`${what} not found`, 404, httpStateText[404]);
const PUBLIC = { status: "published" };

const groupByWorkspace = (spaceTypes) => {
  const map = new Map();
  for (const s of spaceTypes) {
    const key = String(s.workspace);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(s);
  }
  return map;
};

// "type" and the price range look at the workspace's space types.
const listWorkspaces = catchAsync(async (req, res) => {
  const { q, type, neighborhood, amenities, minPrice, maxPrice } = req.query;

  const filter = { ...PUBLIC };
  if (neighborhood && neighborhood !== "All Alexandria") filter.neighborhood = neighborhood;
  if (amenities) {
    const all = amenities.split(",").map((a) => a.trim()).filter(Boolean);
    if (all.length) filter.amenities = { $all: all };
  }
  if (q) {
    const rx = new RegExp(esc(q), "i");
    filter.$or = [{ name: rx }, { address: rx }, { neighborhood: rx }, { amenities: rx }];
  }

  const [workspaces, spaceTypes] = await Promise.all([Workspace.find(filter).sort({ _id: 1 }), SpaceType.find().sort({ _id: 1 })]);
  const byWorkspace = groupByWorkspace(spaceTypes);

  const wantsSpaceFilter = type !== undefined || minPrice !== undefined || maxPrice !== undefined;
  const matches = (s) =>
    (type === undefined || s.type === type) &&
    (minPrice === undefined || s.dayPassPrice >= minPrice) &&
    (maxPrice === undefined || s.dayPassPrice <= maxPrice);

  const result = [];
  for (const w of workspaces) {
    const own = byWorkspace.get(String(w._id)) ?? [];
    if (own.length === 0) continue; // nothing to book
    if (wantsSpaceFilter && !own.some(matches)) continue;
    result.push({
      ...w.toJSON(),
      types: [...new Set(own.map((s) => s.type))],
      startingPrice: Math.min(...own.map((s) => s.dayPassPrice)), // per day
    });
  }
  res.json({ status: httpStateText[200], data: { workspaces: result } });
});

const getWorkspace = catchAsync(async (req, res, next) => {
  const workspace = await Workspace.findOne({ slug: req.params.slug, ...PUBLIC });
  if (!workspace) return next(notFound("Workspace"));
  const spaceTypes = await SpaceType.find({ workspace: workspace._id }).sort({ _id: 1 });
  res.json({ status: httpStateText[200], data: { workspace: { ...workspace.toJSON(), spaceTypes: spaceTypes.map((s) => s.toJSON()) } } });
});

const listOffers = catchAsync(async (req, res) => {
  const workspaces = await Workspace.find({ ...PUBLIC, offerBadge: { $exists: true, $ne: null } }).sort({ _id: 1 });
  const byWorkspace = groupByWorkspace(await SpaceType.find({ workspace: { $in: workspaces.map((w) => w._id) } }));
  const withPrice = workspaces.map((w) => {
    const own = byWorkspace.get(String(w._id)) ?? [];
    return { ...w.toJSON(), types: [...new Set(own.map((s) => s.type))], startingPrice: Math.min(...own.map((s) => s.dayPassPrice)) };
  });
  res.json({ status: httpStateText[200], data: { workspaces: withPrice } });
});

const getMenu = (req, res) => res.json({ status: httpStateText[200], data: { menu: MENU } });

const findWorkspace = async (slug, next) => {
  const workspace = await Workspace.findOne({ slug, ...PUBLIC });
  if (!workspace) next(notFound("Workspace"));
  return workspace;
};

const sendMessage = catchAsync(async (req, res, next) => {
  const workspace = await findWorkspace(req.params.slug, next);
  if (!workspace) return;
  await Message.create({ user: req.currentUser.id, workspace: workspace._id, text: req.body.text });
  res.status(201).json({ status: httpStateText[201], data: null });
});

const placeOrder = catchAsync(async (req, res, next) => {
  const workspace = await findWorkspace(req.params.slug, next);
  if (!workspace) return;

  const catalog = new Map(MENU.flatMap((c) => c.items).map((i) => [i.id, i]));
  const items = [];
  for (const line of req.body.items) {
    const item = catalog.get(line.itemId);
    if (!item) return next(AppError.create(`Unknown menu item: ${line.itemId}`, 422, httpStateText[422]));
    items.push({ itemId: item.id, name: item.name, price: item.price, qty: line.qty, note: line.note ?? "" });
  }
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);
  const order = await Order.create({ user: req.currentUser.id, workspace: workspace._id, items, total, deliverTo: req.body.deliverTo });

  await createNotification(req.currentUser.id, {
    type: "order_placed",
    title: `Café order placed: ${workspace.name}`,
    body: `${count} item${count === 1 ? "" : "s"} (${total} EGP) on its way to ${req.body.deliverTo} in about 10 mins.`,
  });
  res.status(201).json({ status: httpStateText[201], data: { order: { id: String(order._id), total, count, deliverTo: order.deliverTo } } });
});

export { listWorkspaces, getWorkspace, listOffers, getMenu, sendMessage, placeOrder };
