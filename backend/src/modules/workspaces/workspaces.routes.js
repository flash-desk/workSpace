import express from "express";
import authenticate from "../../middlewares/authenticate.js";
import authorize from "../../middlewares/authorize.js";
import uploadMemory from "../../middlewares/uploadMemory.js";
import validate from "../../middlewares/validate.js";
import { listWorkspacesSchema, slugParam, messageSchema, orderSchema, workspaceBodySchema, updateWorkspaceSchema, idParam } from "./workspaces.validation.js";
import { listMine, getMine, createWorkspace, updateWorkspace, deleteWorkspace, uploadPhotos } from "./workspaces.manage.controller.js";
import { listWorkspaces, getWorkspace, listOffers, getMenu, sendMessage, placeOrder } from "./workspaces.controller.js";

const router = express.Router();
const manage = [authenticate, authorize("owner", "admin", "super_admin")];

// fixed paths first, "/:slug" last
router.get("/", validate(listWorkspacesSchema), listWorkspaces);
router.get("/offers", listOffers);
router.get("/menu", getMenu);

// owner: manage own workspaces
router.get("/mine", ...manage, listMine);
router.post("/mine/photos", ...manage, uploadMemory(5, 6).array("photos", 6), uploadPhotos);
router.get("/mine/:id", ...manage, validate(idParam), getMine);
router.put("/mine/:id", ...manage, validate(updateWorkspaceSchema), updateWorkspace);
router.delete("/mine/:id", ...manage, validate(idParam), deleteWorkspace);
router.post("/", ...manage, validate(workspaceBodySchema), createWorkspace);

router.get("/:slug", validate(slugParam), getWorkspace);
router.post("/:slug/messages", authenticate, validate(messageSchema), sendMessage);
router.post("/:slug/orders", authenticate, validate(orderSchema), placeOrder);

export default router;
