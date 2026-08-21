const express = require("express");
const authenticate = require("../middleware/auth.middleware");
const { requirePermission } = require("../middleware/permission.middleware");
const PERMISSIONS = require("../config/permissions");
const {
  checkIn,
  getMyAttendance,
  listDailyAttendance,
  overrideAttendance,
} = require("../controllers/attendance.controller");

const router = express.Router();

router.use(authenticate);

router.post("/check-in", requirePermission(PERMISSIONS.MARK_ATTENDANCE), checkIn);
router.get("/me", requirePermission(PERMISSIONS.MARK_ATTENDANCE), getMyAttendance);
router.get("/", requirePermission(PERMISSIONS.MANAGE_ATTENDANCE), listDailyAttendance);
router.put("/override", requirePermission(PERMISSIONS.MANAGE_ATTENDANCE), overrideAttendance);

module.exports = router;
