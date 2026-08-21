const express = require("express");
const authenticate = require("../middleware/auth.middleware");
const { requirePermission } = require("../middleware/permission.middleware");
const PERMISSIONS = require("../config/permissions");
const {
  listDays,
  listPeriods,
  listClassTimetable,
  listTeacherSchedule,
  getMySchedule,
  listMasterSchedule,
  listEligibleTeachers,
  assignSlot,
  removeSlot,
  swapSlots,
} = require("../controllers/timetableSlot.controller");

const router = express.Router();

router.use(authenticate);

router.get("/days", requirePermission(PERMISSIONS.VIEW_TIMETABLE), listDays);
router.get("/periods", requirePermission(PERMISSIONS.VIEW_TIMETABLE), listPeriods);
router.get("/class/:classId", requirePermission(PERMISSIONS.VIEW_TIMETABLE), listClassTimetable);
router.get(
  "/teacher/:staffId",
  requirePermission(PERMISSIONS.VIEW_TIMETABLE),
  listTeacherSchedule
);
router.get("/my-schedule", requirePermission(PERMISSIONS.VIEW_TIMETABLE), getMySchedule);
router.get("/master", requirePermission(PERMISSIONS.VIEW_TIMETABLE), listMasterSchedule);

router.get(
  "/eligible-teachers",
  requirePermission(PERMISSIONS.MANAGE_TIMETABLE),
  listEligibleTeachers
);
router.post("/slots", requirePermission(PERMISSIONS.MANAGE_TIMETABLE), assignSlot);
router.delete("/slots/:id", requirePermission(PERMISSIONS.MANAGE_TIMETABLE), removeSlot);
router.patch("/slots/swap", requirePermission(PERMISSIONS.MANAGE_TIMETABLE), swapSlots);

module.exports = router;
