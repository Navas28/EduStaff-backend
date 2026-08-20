const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const ApiResponse = require("../utils/apiResponse");
const Role = require("../models/role.model");
const User = require("../models/user.model");
const PERMISSIONS = require("../config/permissions");

const validatePermissions = (permissions = []) => {
  const invalid = permissions.filter((permission) => !Object.values(PERMISSIONS).includes(permission));
  if (invalid.length > 0) {
    throw new ApiError(400, `Unknown permissions: ${invalid.join(", ")}`);
  }
};

const listPermissions = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, Object.values(PERMISSIONS)));
});

const createRole = asyncHandler(async (req, res) => {
  const { name, description, permissions = [] } = req.body;

  if (!name) {
    throw new ApiError(400, "Role name is required");
  }

  validatePermissions(permissions);

  const existing = await Role.findOne({ name });
  if (existing) {
    throw new ApiError(409, "A role with this name already exists");
  }

  const role = await Role.create({ name, description, permissions });

  res.status(201).json(new ApiResponse(201, role, "Role created"));
});

const getRoles = asyncHandler(async (req, res) => {
  const roles = await Role.find().sort({ name: 1 });
  res.status(200).json(new ApiResponse(200, roles));
});

const getRoleById = asyncHandler(async (req, res) => {
  const role = await Role.findById(req.params.id);
  if (!role) throw new ApiError(404, "Role not found");
  res.status(200).json(new ApiResponse(200, role));
});

const updateRole = asyncHandler(async (req, res) => {
  const { name, description, permissions } = req.body;

  if (permissions) {
    validatePermissions(permissions);
  }

  const role = await Role.findByIdAndUpdate(
    req.params.id,
    { name, description, permissions },
    { new: true, runValidators: true }
  );

  if (!role) throw new ApiError(404, "Role not found");

  res.status(200).json(new ApiResponse(200, role, "Role updated"));
});

const deleteRole = asyncHandler(async (req, res) => {
  const assignedCount = await User.countDocuments({ roleId: req.params.id });
  if (assignedCount > 0) {
    throw new ApiError(409, "This role is still assigned to staff — reassign them before deleting it");
  }

  const role = await Role.findByIdAndDelete(req.params.id);
  if (!role) throw new ApiError(404, "Role not found");

  res.status(200).json(new ApiResponse(200, null, "Role deleted"));
});

module.exports = {
  listPermissions,
  createRole,
  getRoles,
  getRoleById,
  updateRole,
  deleteRole,
};
