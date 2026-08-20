const ApiError = require("../utils/apiError");

const requirePermission = (...permissions) => (req, res, next) => {
  const { user } = req;

  if (user.isSuperAdmin) return next();

  const userPermissions = user.roleId?.permissions || [];
  const hasAllPermissions = permissions.every((permission) =>
    userPermissions.includes(permission)
  );

  if (!hasAllPermissions) {
    throw new ApiError(403, "You don't have permission to do this");
  }

  next();
};

const requireSuperAdmin = (req, res, next) => {
  if (!req.user.isSuperAdmin) {
    throw new ApiError(403, "Only the Super Admin can do this");
  }
  next();
};

module.exports = { requirePermission, requireSuperAdmin };
