const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const ApiResponse = require("../utils/apiResponse");
const User = require("../models/user.model");
const Role = require("../models/role.model");
const generateTempPassword = require("../utils/generateTempPassword");

const createStaffAccount = asyncHandler(async (req, res) => {
  const { name, email, roleId } = req.body;

  if (!name || !email) {
    throw new ApiError(400, "Name and email are required");
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, "An account with this email already exists");
  }

  let role = null;
  if (roleId) {
    role = await Role.findById(roleId);
    if (!role) throw new ApiError(404, "Selected role does not exist");
  }

  const temporaryPassword = generateTempPassword();

  const user = await User.create({
    name,
    email,
    password: temporaryPassword,
    roleId: role?._id || null,
  });

  res.status(201).json(
    new ApiResponse(
      201,
      {
        id: user._id,
        name: user.name,
        email: user.email,
        temporaryPassword,
      },
      "Staff account created"
    )
  );
});

const listUsers = asyncHandler(async (req, res) => {
  const { status = "ACTIVE" } = req.query;

  const users = await User.find({ status }).populate("roleId").sort({ createdAt: -1 });

  res.status(200).json(new ApiResponse(200, users));
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).populate("roleId");
  if (!user) throw new ApiError(404, "Staff account not found");
  res.status(200).json(new ApiResponse(200, user));
});

const assignRole = asyncHandler(async (req, res) => {
  const { roleId } = req.body;

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "Staff account not found");

  if (roleId) {
    const role = await Role.findById(roleId);
    if (!role) throw new ApiError(404, "Selected role does not exist");
    user.roleId = role._id;
  } else {
    user.roleId = null;
  }

  await user.save();

  res.status(200).json(new ApiResponse(200, user, "Role updated"));
});

const archiveUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "Staff account not found");

  if (user.isSuperAdmin) {
    throw new ApiError(400, "The Super Admin account cannot be archived");
  }

  if (user.roleId) {
    throw new ApiError(400, "Remove this account's role before archiving it");
  }

  user.status = "ARCHIVED";
  await user.save();

  res.status(200).json(new ApiResponse(200, user, "Staff account archived"));
});

const restoreUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "Staff account not found");

  user.status = "ACTIVE";
  user.roleId = null;
  await user.save();

  res.status(200).json(new ApiResponse(200, user, "Staff account restored"));
});

const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "Staff account not found");

  const temporaryPassword = generateTempPassword();
  user.password = temporaryPassword;
  await user.save();

  res.status(200).json(
    new ApiResponse(
      200,
      {
        id: user._id,
        name: user.name,
        email: user.email,
        temporaryPassword,
      },
      "Password reset"
    )
  );
});

module.exports = {
  createStaffAccount,
  listUsers,
  getUserById,
  assignRole,
  archiveUser,
  restoreUser,
  resetPassword,
};
