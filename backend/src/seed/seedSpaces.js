
//   npm run seed
import "dotenv/config";
import { readFileSync } from "node:fs";
import mongoose from "mongoose";
import { Venue, Space, Message, Order } from "../modules/spaces/spaces.model.js";
import Booking from "../modules/bookings/bookings.model.js";
import Notification from "../modules/notifications/notifications.model.js";

const { venues } = JSON.parse(readFileSync(new URL("./spaces.seed.json", import.meta.url)));

await mongoose.connect(process.env.MONGO_URI);
const db = mongoose.connection.db;

const legacy = [
  [Venue, { unit: { $exists: true } }, "venues"],
  [Booking, { unitId: { $exists: true } }, "bookings"],
  [Notification, { kind: { $exists: true } }, "notifications"],
  [Message, { unit: { $exists: true } }, "messages"],
  [Order, { unit: { $exists: true } }, "orders"],
];
for (const [Model, filter, name] of legacy) {
  const { deletedCount } = await Model.collection.deleteMany(filter);
  if (deletedCount) console.log(`removed ${deletedCount} old-format ${name}`);
}
if ((await db.listCollections({ name: "units" }).toArray()).length) { await db.dropCollection("units"); console.log("dropped old 'units' collection"); }

for (const { spaces, ...venueData } of venues) {
  const venue = await Venue.findOneAndUpdate({ slug: venueData.slug }, { $set: venueData }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true });
  for (const s of spaces) await Space.updateOne({ slug: s.slug }, { $set: { ...s, venue: venue._id } }, { upsert: true });
}
console.log(`Seeded ${venues.length} venues and ${venues.reduce((n, v) => n + v.spaces.length, 0)} spaces`);
await mongoose.disconnect();
