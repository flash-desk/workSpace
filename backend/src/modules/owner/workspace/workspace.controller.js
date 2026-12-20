
import workspaceService from "./workspace.service.js";
import catchAsync from "../../../middlewares/catchAsync.js";
import httpStateText from "../../../utils/httpStateText.js";

const createWorkspace = catchAsync(async (req, res) => {
  const ownerId = req.currentUser.id;

  const workspace = await workspaceService.createWorkspace(
    ownerId,
    req.body
  );

  res.status(201).json({
    status: httpStateText[201],
    data: { workspace },
  });
});

const getMyWorkspaces = catchAsync(async (req, res) => {
  const ownerId = req.currentUser.id;

  const workspaces = await workspaceService.getOwnerWorkspaces(ownerId);

  res.status(200).json({
    status: httpStateText[200],
    results: workspaces.length,
    data: {
      workspaces,
    },
  });
});

const updateWorkspace = catchAsync(async (req, res) => {
  const ownerId = req.currentUser.id;
  const { id } = req.params;

  const workspace = await workspaceService.updateWorkspace(
    ownerId,
    id,
    req.body
  );

  if (!workspace) {
    return res.status(404).json({
      status: httpStateText[404],
      message: "Workspace not found",
      data: null,
    });
  }

  res.status(200).json({
    status: httpStateText[200],
    data: {
      workspace,
    },
  });
});

export {
  createWorkspace,
  getMyWorkspaces,
  updateWorkspace,
};
