import catchAsync from "../../middlewares/catchAsync.js";
import AppError from "../../errors/AppError.js";
import httpStateText from "../../utils/httpStateText.js";
import { Venue, Space, Message, Order } from "./spaces.model.js";
import { createNotification } from "../notifications/notifications.service.js";
import MENU from "../../seed/menu.json" with { type: "json" };

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const notFound = (what) => AppError.create(`${what} not found`, 404, httpStateText[404]);

// A space as the client sees it, with its venue attached.
const spaceDTO = (space, venue, extra = {}) => ({ ...space.toJSON(), venue: { ...venue.toJSON(), ...extra } });

// Venues are filtered here; "type" and the price range look at the venue's spaces.
const listVenues = catchAsync(async (req, res) => {
  const { q, type, area, amenities, minPrice, maxPrice } = req.query;

  const venueFilter = {};
  if (area && area !== "All Alexandria") venueFilter.area = area;
  if (amenities) {
    const all = amenities.split(",").map((a) => a.trim()).filter(Boolean);
    if (all.length) venueFilter.amenities = { $all: all };
  }
  if (q) {
    const rx = new RegExp(esc(q), "i");
    venueFilter.$or = [{ name: rx }, { address: rx }, { area: rx }, { amenities: rx }];
  }

  const [venues, spaces] = await Promise.all([
    Venue.find(venueFilter).sort({ _id: 1 }),
    Space.find().sort({ _id: 1 }).select("slug venue type priceFullDay"),
  ]);

  const byVenue = new Map();
  for (const s of spaces) {
    const key = String(s.venue);
    if (!byVenue.has(key)) byVenue.set(key, []);
    byVenue.get(key).push(s);
  }

  const wantsSpaceFilter = type !== undefined || minPrice !== undefined || maxPrice !== undefined;
  const matches = (s) =>
    (type === undefined || s.type === type) &&
    (minPrice === undefined || s.priceFullDay >= minPrice) &&
    (maxPrice === undefined || s.priceFullDay <= maxPrice);

  const result = [];
  for (const v of venues) {
    const own = byVenue.get(String(v._id)) ?? [];
    const matching = own.filter(matches);
    if (wantsSpaceFilter && matching.length === 0) continue;
    if (own.length === 0) continue; // nothing to book
    result.push({
      ...v.toJSON(),
      types: [...new Set(own.map((s) => s.type))],
      startingPrice: Math.min(...own.map((s) => s.priceFullDay)), // per day
      spaceId: (matching[0] ?? own[0]).slug, // the space its card opens
    });
  }
  res.json({ status: httpStateText[200], data: { venues: result } });
});

const getSpace = catchAsync(async (req, res, next) => {
  const space = await Space.findOne({ slug: req.params.slug }).populate("venue");
  if (!space) return next(notFound("Space"));
  const spaceCount = await Space.countDocuments({ venue: space.venue._id });
  res.json({ status: httpStateText[200], data: { space: spaceDTO(space, space.venue, { spaceCount }) } });
});

const listOffers = catchAsync(async (req, res) => {
  const spaces = await Space.find({ offerBadge: { $exists: true, $ne: null } }).sort({ _id: 1 }).populate("venue");
  res.json({ status: httpStateText[200], data: { spaces: spaces.map((s) => spaceDTO(s, s.venue)) } });
});

const getMenu = (req, res) => res.json({ status: httpStateText[200], data: { menu: MENU } });

const findSpace = async (slug, next) => {
  const space = await Space.findOne({ slug }).populate("venue", "name");
  if (!space) next(notFound("Space"));
  return space;
};

const sendMessage = catchAsync(async (req, res, next) => {
  const space = await findSpace(req.params.slug, next);
  if (!space) return;
  await Message.create({ user: req.currentUser.id, space: space._id, text: req.body.text });
  res.status(201).json({ status: httpStateText[201], data: null });
});

const placeOrder = catchAsync(async (req, res, next) => {
  const space = await findSpace(req.params.slug, next);
  if (!space) return;

  const catalog = new Map(MENU.flatMap((c) => c.items).map((i) => [i.id, i]));
  const items = [];
  for (const line of req.body.items) {
    const item = catalog.get(line.itemId);
    if (!item) return next(AppError.create(`Unknown menu item: ${line.itemId}`, 422, httpStateText[422]));
    items.push({ itemId: item.id, name: item.name, price: item.price, qty: line.qty, note: line.note ?? "" });
  }
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);
  const order = await Order.create({ user: req.currentUser.id, space: space._id, items, total, deliverTo: req.body.deliverTo });

  await createNotification(req.currentUser.id, {
    type: "order_placed",
    title: `Café order placed: ${space.venue.name}`,
    body: `${count} item${count === 1 ? "" : "s"} (${total} EGP) on its way to ${req.body.deliverTo} in about 10 mins.`,
  });
  res.status(201).json({ status: httpStateText[201], data: { order: { id: String(order._id), total, count, deliverTo: order.deliverTo } } });
});

export { listVenues, getSpace, listOffers, getMenu, sendMessage, placeOrder };
