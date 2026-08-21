const express = require("express");
const authenticate = require("../middleware/auth.middleware");
const { requirePermission } = require("../middleware/permission.middleware");
const PERMISSIONS = require("../config/permissions");
const {
  applyLeave,
  listMyLeaves,
  listLeaves,
  approveLeave,
  rejectLeave,
  getSubstitutePlan,
  assignSubstitute,
  removeSubstitute,
  getMySubstituteDuties,
} = require("../controllers/leave.controller");

const router = express.Router();

router.use(authenticate);

router.post("/", requirePermission(PERMISSIONS.APPLY_LEAVE), applyLeave);
router.get("/mine", requirePermission(PERMISSIONS.APPLY_LEAVE), listMyLeaves);
router.get("/", requirePermission(PERMISSIONS.APPROVE_LEAVES), listLeaves);
router.patch("/:id/approve", requirePermission(PERMISSIONS.APPROVE_LEAVES), approveLeave);
router.patch("/:id/reject", requirePermission(PERMISSIONS.APPROVE_LEAVES), rejectLeave);

router.get(
  "/:id/substitute-plan",
  requirePermission(PERMISSIONS.ASSIGN_SUBSTITUTE),
  getSubstitutePlan
);
router.post("/:id/substitute", requirePermission(PERMISSIONS.ASSIGN_SUBSTITUTE), assignSubstitute);
router.delete(
  "/substitute/:id",
  requirePermission(PERMISSIONS.ASSIGN_SUBSTITUTE),
  removeSubstitute
);
router.get("/substitute-duties/mine", getMySubstituteDuties);

module.exports = router;
