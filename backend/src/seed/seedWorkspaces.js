// Loads the demo catalog (workspaces and their space types). Safe to re-run: it upserts by slug / name,
// so ids (and bookings that point at them) stay the same.
//   npm run seed
import "dotenv/config";
import { readFileSync } from "node:fs";
import mongoose from "mongoose";
import { Workspace, SpaceType, Message, Order } from "../modules/workspaces/workspaces.model.js";
import Booking from "../modules/bookings/bookings.model.js";
import Notification from "../modules/notifications/notifications.model.js";

const { workspaces } = JSON.parse(readFileSync(new URL("./workspaces.seed.json", import.meta.url)));

await mongoose.connect(process.env.MONGO_URI);
const db = mongoose.connection.db;

// One-time cleanup of the older versions of this schema (venues / spaces). Only touches old-shaped data.
for (const name of ["venues", "spaces", "units"]) {
  if ((await db.listCollections({ name }).toArray()).length) { await db.dropCollection(name); console.log(`dropped old '${name}' collection`); }
}
const legacy = [
  [Booking, { $or: [{ space: { $exists: true } }, { unitId: { $exists: true } }] }, "bookings"],
  [Notification, { kind: { $exists: true } }, "notifications"],
  [Message, { $or: [{ space: { $exists: true } }, { unit: { $exists: true } }] }, "messages"],
  [Order, { $or: [{ space: { $exists: true } }, { unit: { $exists: true } }] }, "orders"],
];
for (const [Model, filter, name] of legacy) {
  const { deletedCount } = await Model.collection.deleteMany(filter);
  if (deletedCount) console.log(`removed ${deletedCount} old-format ${name}`);
}

for (const { spaceTypes, ...data } of workspaces) {
  const workspace = await Workspace.findOneAndUpdate({ slug: data.slug }, { $set: data }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true });
  for (const s of spaceTypes) await SpaceType.updateOne({ workspace: workspace._id, name: s.name }, { $set: { ...s, workspace: workspace._id } }, { upsert: true });
}
console.log(`Seeded ${workspaces.length} workspaces and ${workspaces.reduce((n, w) => n + w.spaceTypes.length, 0)} space types`);
await mongoose.disconnect();
