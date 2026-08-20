const express = require("express");
const authenticate = require("../middleware/auth.middleware");
const { requirePermission, requireSuperAdmin } = require("../middleware/permission.middleware");
const PERMISSIONS = require("../config/permissions");
const {
  listPermissions,
  createRole,
  getRoles,
  getRoleById,
  updateRole,
  deleteRole,
} = require("../controllers/role.controller");

const router = express.Router();

router.use(authenticate);

router.get("/permissions", requirePermission(PERMISSIONS.MANAGE_STAFF), listPermissions);
router.get("/", requirePermission(PERMISSIONS.MANAGE_STAFF), getRoles);
router.get("/:id", requirePermission(PERMISSIONS.MANAGE_STAFF), getRoleById);

router.post("/", requireSuperAdmin, createRole);
router.patch("/:id", requireSuperAdmin, updateRole);
router.delete("/:id", requireSuperAdmin, deleteRole);

module.exports = router;
