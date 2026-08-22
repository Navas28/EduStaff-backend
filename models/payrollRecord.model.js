const mongoose = require("mongoose");

const lineItemSchema = {
  title: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
};

const payrollRecordSchema = new mongoose.Schema(
  {
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StaffProfile",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    month: {
      type: Number,
      min: 1,
      max: 12,
      required: true,
    },
    year: {
      type: Number,
      required: true,
    },
    baseSalary: {
      type: Number,
      required: true,
      min: 0,
    },
    earnings: {
      type: [lineItemSchema],
      default: [],
    },
    deductions: {
      type: [lineItemSchema],
      default: [],
    },
    unpaidAbsentDays: {
      type: Number,
      default: 0,
      min: 0,
    },
    absentDeductionAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    grossSalary: {
      type: Number,
      required: true,
    },
    totalDeductions: {
      type: Number,
      required: true,
    },
    netSalary: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "PAID"],
      default: "DRAFT",
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    paymentDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

payrollRecordSchema.index({ staffId: 1, month: 1, year: 1 }, { unique: true });

module.exports = mongoose.model("PayrollRecord", payrollRecordSchema);
