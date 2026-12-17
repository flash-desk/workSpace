import express from "express";
import authenticate from "../../middlewares/authenticate.js";
import { list, markAllRead, markRead, remove, removeAll } from "./notifications.controller.js";

const router = express.Router();
router.use(authenticate);

router.get("/", list);
router.patch("/read-all", markAllRead); // static routes before "/:id"
router.delete("/", removeAll);
router.patch("/:id/read", markRead);
router.delete("/:id", remove);

export default router;
