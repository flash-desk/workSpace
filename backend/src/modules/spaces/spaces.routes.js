import express from "express";
import authenticate from "../../middlewares/authenticate.js";
import validate from "../../middlewares/validate.js";
import { listVenuesSchema, slugParam, messageSchema, orderSchema } from "./spaces.validation.js";
import { listVenues, getSpace, listOffers, getMenu, sendMessage, placeOrder } from "./spaces.controller.js";

const router = express.Router();

router.get("/venues", validate(listVenuesSchema), listVenues);
router.get("/offers", listOffers);
router.get("/menu", getMenu);
router.get("/:slug", validate(slugParam), getSpace);
router.post("/:slug/messages", authenticate, validate(messageSchema), sendMessage);
router.post("/:slug/orders", authenticate, validate(orderSchema), placeOrder);

export default router;
