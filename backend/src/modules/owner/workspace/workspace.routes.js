import express from "express";

import authenticate from "../../../middlewares/authenticate.js";
import authorize from "../../../middlewares/authorize.js";
import validate from "../../../middlewares/validate.js";
import userRoles from "../../../utils/roles.js";

import {
  createWorkspaceSchema,
  updateWorkspaceSchema,
} from "./workspace.validation.js";

import {
  createWorkspace,
  getMyWorkspaces,
  updateWorkspace,
} from "./workspace.controller.js";

const router = express.Router();

// Only authenticated owners can access these routes
router.use(authenticate, authorize(userRoles.OWNER));

// Workspace routes
router
  .route("/")
  .post(validate(createWorkspaceSchema), createWorkspace)
  .get(getMyWorkspaces);

router
  .route("/:id")
  .patch(validate(updateWorkspaceSchema), updateWorkspace);
export default router;