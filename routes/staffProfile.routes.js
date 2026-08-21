const express = require("express");
const authenticate = require("../middleware/auth.middleware");
const { requirePermission } = require("../middleware/permission.middleware");
const PERMISSIONS = require("../config/permissions");
const {
  listClasses,
  listSubjects,
  createStaffProfile,
  listStaffProfiles,
  getStaffProfileById,
  updateStaffProfile,
  allocateTeachingDetails,
  assignClassTeacher,
} = require("../controllers/staffProfile.controller");

const router = express.Router();

router.use(authenticate);

// Just static reference lists (24 class codes, 5 subjects), not staff data — any authenticated
// user can read them, since other modules (e.g. Timetable) need them too.
router.get("/classes", listClasses);
router.get("/subjects", listSubjects);

router.post("/", requirePermission(PERMISSIONS.MANAGE_STAFF), createStaffProfile);
router.get("/", requirePermission(PERMISSIONS.MANAGE_STAFF), listStaffProfiles);
router.get("/:id", requirePermission(PERMISSIONS.MANAGE_STAFF), getStaffProfileById);
router.patch("/:id", requirePermission(PERMISSIONS.MANAGE_STAFF), updateStaffProfile);

router.patch(
  "/:id/allocation",
  requirePermission(PERMISSIONS.ALLOCATE_TEACHER_CLASSES),
  allocateTeachingDetails
);
router.patch(
  "/:id/class-teacher",
  requirePermission(PERMISSIONS.ALLOCATE_TEACHER_CLASSES),
  assignClassTeacher
);

module.exports = router;
