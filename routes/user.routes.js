const express = require("express");
const authenticate = require("../middleware/auth.middleware");
const { requirePermission } = require("../middleware/permission.middleware");
const PERMISSIONS = require("../config/permissions");
const {
  createStaffAccount,
  listUsers,
  getUserById,
  assignRole,
  archiveUser,
  restoreUser,
  resetPassword,
} = require("../controllers/user.controller");

const router = express.Router();

router.use(authenticate, requirePermission(PERMISSIONS.MANAGE_STAFF));

router.post("/", createStaffAccount);
router.get("/", listUsers);
router.get("/:id", getUserById);
router.patch("/:id/role", assignRole);
router.patch("/:id/archive", archiveUser);
router.patch("/:id/restore", restoreUser);
router.post("/:id/reset-password", resetPassword);

module.exports = router;
