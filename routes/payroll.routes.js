const express = require("express");
const authenticate = require("../middleware/auth.middleware");
const { requirePermission } = require("../middleware/permission.middleware");
const PERMISSIONS = require("../config/permissions");
const {
  generateDraftPayroll,
  listPayroll,
  getPayrollById,
  updatePayrollDraft,
  publishPayroll,
  markPayrollPaid,
  getMyPayslips,
  downloadPayslip,
} = require("../controllers/payroll.controller");

const router = express.Router();

router.use(authenticate);

router.get("/mine", requirePermission(PERMISSIONS.VIEW_OWN_PAYSLIP), getMyPayslips);
router.get("/:id/download", downloadPayslip);

router.post("/generate", requirePermission(PERMISSIONS.MANAGE_PAYROLL), generateDraftPayroll);
router.get("/", requirePermission(PERMISSIONS.MANAGE_PAYROLL), listPayroll);
router.get("/:id", requirePermission(PERMISSIONS.MANAGE_PAYROLL), getPayrollById);
router.patch("/:id", requirePermission(PERMISSIONS.MANAGE_PAYROLL), updatePayrollDraft);
router.patch("/:id/publish", requirePermission(PERMISSIONS.MANAGE_PAYROLL), publishPayroll);
router.patch("/:id/mark-paid", requirePermission(PERMISSIONS.MANAGE_PAYROLL), markPayrollPaid);

module.exports = router;
