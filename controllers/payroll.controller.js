const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const ApiResponse = require("../utils/apiResponse");
const PayrollRecord = require("../models/payrollRecord.model");
const StaffProfile = require("../models/staffProfile.model");
const generatePayslipPdf = require("../utils/generatePayslipPdf");

const STAFF_POPULATE = {
  path: "staffId",
  select: "staffCode designation userId",
  populate: { path: "userId", select: "name email" },
};

const sumAmounts = (items = []) => items.reduce((total, item) => total + item.amount, 0);

const recalculate = (record) => {
  record.grossSalary = record.baseSalary + sumAmounts(record.earnings);
  record.totalDeductions = sumAmounts(record.deductions) + record.absentDeductionAmount;
  record.netSalary = record.grossSalary - record.totalDeductions;
};

const generateDraftPayroll = asyncHandler(async (req, res) => {
  const { month, year } = req.body;

  if (!month || !year || month < 1 || month > 12) {
    throw new ApiError(400, "A valid month and year are required");
  }

  const profiles = await StaffProfile.find().populate("userId", "status");
  const activeProfiles = profiles.filter((profile) => profile.userId?.status === "ACTIVE");

  const created = [];
  for (const profile of activeProfiles) {
    const existing = await PayrollRecord.findOne({ staffId: profile._id, month, year });
    if (existing) continue;

    const record = new PayrollRecord({
      staffId: profile._id,
      userId: profile.userId._id,
      month,
      year,
      baseSalary: profile.salaryStructure?.baseSalary || 0,
      earnings: profile.salaryStructure?.allowances || [],
      deductions: profile.salaryStructure?.deductions || [],
      unpaidAbsentDays: 0,
      absentDeductionAmount: 0,
    });
    recalculate(record);
    await record.save();
    created.push(record);
  }

  res
    .status(201)
    .json(new ApiResponse(201, created, `${created.length} payroll draft(s) generated`));
});

const listPayroll = asyncHandler(async (req, res) => {
  const { month, year, status } = req.query;

  const query = {};
  if (month) query.month = Number(month);
  if (year) query.year = Number(year);
  if (status) query.status = status;

  const records = await PayrollRecord.find(query)
    .populate(STAFF_POPULATE)
    .sort({ year: -1, month: -1 });

  res.status(200).json(new ApiResponse(200, records));
});

const getPayrollById = asyncHandler(async (req, res) => {
  const record = await PayrollRecord.findById(req.params.id).populate(STAFF_POPULATE);
  if (!record) throw new ApiError(404, "Payroll record not found");
  res.status(200).json(new ApiResponse(200, record));
});

const updatePayrollDraft = asyncHandler(async (req, res) => {
  const { earnings, deductions, unpaidAbsentDays, absentDeductionAmount } = req.body;

  const record = await PayrollRecord.findById(req.params.id);
  if (!record) throw new ApiError(404, "Payroll record not found");
  if (record.status !== "DRAFT") {
    throw new ApiError(400, "Only draft payroll records can be edited");
  }

  if (earnings) record.earnings = earnings;
  if (deductions) record.deductions = deductions;
  if (typeof unpaidAbsentDays === "number") record.unpaidAbsentDays = unpaidAbsentDays;
  if (typeof absentDeductionAmount === "number") record.absentDeductionAmount = absentDeductionAmount;

  recalculate(record);
  await record.save();
  await record.populate(STAFF_POPULATE);

  res.status(200).json(new ApiResponse(200, record, "Payroll draft updated"));
});

const publishPayroll = asyncHandler(async (req, res) => {
  const record = await PayrollRecord.findById(req.params.id);
  if (!record) throw new ApiError(404, "Payroll record not found");
  if (record.status !== "DRAFT") {
    throw new ApiError(400, "Only draft payroll records can be published");
  }

  record.status = "PUBLISHED";
  record.processedBy = req.user._id;
  record.publishedAt = new Date();
  await record.save();
  await record.populate(STAFF_POPULATE);

  res.status(200).json(new ApiResponse(200, record, "Payroll published"));
});

const markPayrollPaid = asyncHandler(async (req, res) => {
  const record = await PayrollRecord.findById(req.params.id);
  if (!record) throw new ApiError(404, "Payroll record not found");
  if (record.status !== "PUBLISHED") {
    throw new ApiError(400, "Only published payroll records can be marked as paid");
  }

  record.status = "PAID";
  record.paymentDate = new Date();
  await record.save();
  await record.populate(STAFF_POPULATE);

  res.status(200).json(new ApiResponse(200, record, "Payroll marked as paid"));
});

const getMyPayslips = asyncHandler(async (req, res) => {
  const records = await PayrollRecord.find({
    userId: req.user._id,
    status: { $in: ["PUBLISHED", "PAID"] },
  }).sort({ year: -1, month: -1 });

  res.status(200).json(new ApiResponse(200, records));
});

const downloadPayslip = asyncHandler(async (req, res) => {
  const record = await PayrollRecord.findById(req.params.id).populate(STAFF_POPULATE);
  if (!record) throw new ApiError(404, "Payroll record not found");
  if (record.status === "DRAFT") {
    throw new ApiError(403, "This payslip hasn't been published yet");
  }

  const userPermissions = req.user.roleId?.permissions || [];
  const isOwner = record.userId.toString() === req.user._id.toString();
  const canManage = req.user.isSuperAdmin || userPermissions.includes("MANAGE_PAYROLL");
  const canViewOwn = isOwner && userPermissions.includes("VIEW_OWN_PAYSLIP");

  if (!canManage && !canViewOwn) {
    throw new ApiError(403, "You don't have permission to do this");
  }

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="payslip-${record.staffId.staffCode}-${record.month}-${record.year}.pdf"`
  );

  generatePayslipPdf(record).pipe(res);
});

module.exports = {
  generateDraftPayroll,
  listPayroll,
  getPayrollById,
  updatePayrollDraft,
  publishPayroll,
  markPayrollPaid,
  getMyPayslips,
  downloadPayslip,
};
