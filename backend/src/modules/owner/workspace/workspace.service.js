
import Workspace from "./workspace.model.js";
import Organization from "../organization/organization.model.js";
import User from "../../users/users.model.js";

const getOrCreateOrganization = async (ownerId) => {
  let organization = await Organization.findOne({ ownerId });

  if (!organization) {
    const owner = await User.findById(ownerId);

    if (!owner) {
      throw new Error("Owner not found");
    }

    organization = await Organization.create({
      ownerId,
      name: `${owner.firstName} ${owner.lastName}`,
    });
  }

  return organization;
};

const createWorkspace = async (ownerId, workspaceData) => {
  const organization = await getOrCreateOrganization(ownerId);

  const workspace = await Workspace.create({
    ...workspaceData,
    organizationId: organization._id,
  });

  return workspace;
};

const getOwnerWorkspaces = async (ownerId) => {
  const organizations = await Organization.find({ ownerId }).select("_id");

  const organizationIds = organizations.map(
    (organization) => organization._id
  );

  return Workspace.find({
    organizationId: { $in: organizationIds },
  });
};

const updateWorkspace = async (ownerId, workspaceId, updateData) => {
  const organizations = await Organization.find({ ownerId }).select("_id");

  const organizationIds = organizations.map(
    (organization) => organization._id
  );

  return Workspace.findOneAndUpdate(
    {
      _id: workspaceId,
      organizationId: { $in: organizationIds },
    },
    updateData,
    {
      new: true,
      runValidators: true,
    }
  );
};

export default {
  createWorkspace,
  getOwnerWorkspaces,
  updateWorkspace,
};
