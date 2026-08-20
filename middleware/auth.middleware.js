const jwt = require("jsonwebtoken");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const User = require("../models/user.model");

const authenticate = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.accessToken;

  if (!token) {
    throw new ApiError(401, "You must be logged in to do this");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new ApiError(401, "Your session has expired, please log in again");
  }

  const user = await User.findById(decoded.id).populate("roleId");

  if (!user || user.status !== "ACTIVE") {
    throw new ApiError(401, "Your account is no longer active");
  }

  req.user = user;
  next();
});

module.exports = authenticate;
