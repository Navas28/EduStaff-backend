const express = require("express");
const authenticate = require("../middleware/auth.middleware");
const { requirePermission } = require("../middleware/permission.middleware");
const PERMISSIONS = require("../config/permissions");
const {
  createNotice,
  listFeed,
  listAllNotices,
  updateNotice,
  deleteNotice,
} = require("../controllers/notice.controller");

const router = express.Router();

router.use(authenticate);

router.get("/", requirePermission(PERMISSIONS.VIEW_NOTICES), listFeed);

router.get("/manage/all", requirePermission(PERMISSIONS.MANAGE_NOTICES), listAllNotices);
router.post("/", requirePermission(PERMISSIONS.MANAGE_NOTICES), createNotice);
router.patch("/:id", requirePermission(PERMISSIONS.MANAGE_NOTICES), updateNotice);
router.delete("/:id", requirePermission(PERMISSIONS.MANAGE_NOTICES), deleteNotice);

module.exports = router;
