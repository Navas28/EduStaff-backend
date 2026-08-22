const mongoose = require("mongoose");
const CLASSES = require("../config/classes");
const SUBJECTS = require("../config/subjects");

const staffProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    staffCode: {
      type: String,
      required: true,
      unique: true,
    },
    staffType: {
      type: String,
      enum: ["TEACHING", "NON_TEACHING"],
      required: true,
    },
    designation: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    emergencyContact: {
      type: String,
      trim: true,
      default: "",
    },
    gender: {
      type: String,
      enum: ["MALE", "FEMALE"],
      required: true,
    },
    dob: {
      type: Date,
      required: true,
    },
    joiningDate: {
      type: Date,
      required: true,
    },
    qualification: {
      type: String,
      trim: true,
      default: "",
    },
    qualifiedSubject: {
      type: String,
      enum: Object.values(SUBJECTS),
      default: null,
    },
    assignedClasses: {
      type: [String],
      enum: CLASSES,
      default: [],
    },
    classTeacherOf: {
      type: String,
      enum: CLASSES,
      default: null,
    },
    avatarUrl: {
      type: String,
      default: "",
    },
    salaryStructure: {
      baseSalary: {
        type: Number,
        default: 0,
        min: 0,
      },
      allowances: {
        type: [{ title: { type: String, required: true, trim: true }, amount: { type: Number, required: true, min: 0 } }],
        default: [],
      },
      deductions: {
        type: [{ title: { type: String, required: true, trim: true }, amount: { type: Number, required: true, min: 0 } }],
        default: [],
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("StaffProfile", staffProfileSchema);
