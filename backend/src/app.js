import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import notFound from "./middlewares/notFound.js";
import globalErrorHandler from "./middlewares/globalErrorHandler.js";
import authRoutes from "./modules/auth/auth.routes.js"
import userRoutes from "./modules/users/users.routes.js";
import workspacesRoutes from "./modules/workspaces/workspaces.routes.js";
import bookingsRoutes from "./modules/bookings/bookings.routes.js";
import notificationsRoutes from "./modules/notifications/notifications.routes.js";
import plansRoutes from "./modules/plans/plans.routes.js";
import { UPLOADS_DIR } from "./integrations/fileStorage.service.js";


const app = express();
app.use(
  cors({
    seurity: false,
    origin: process.env.CLIENT_URL,
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());

// uploaded images (workspace photos, avatars)
app.use("/uploads", express.static(UPLOADS_DIR, { maxAge: "7d" }));

app.get("/health", (req, res) => res.json({ status: "OK" }));

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/workspaces", workspacesRoutes);
app.use("/api/v1/bookings", bookingsRoutes);
app.use("/api/v1/notifications", notificationsRoutes);
app.use("/api/v1/plans", plansRoutes);

app.use(notFound);
app.use(globalErrorHandler);

export default app;
