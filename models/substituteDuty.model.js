const mongoose = require("mongoose");
const CLASSES = require("../config/classes");
const SUBJECTS = require("../config/subjects");

const substituteDutySchema = new mongoose.Schema(
  {
    leaveRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LeaveRequest",
      required: true,
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
    },
    periodNumber: {
      type: Number,
      enum: [1, 2, 3, 4, 5],
      required: true,
    },
    classId: {
      type: String,
      enum: CLASSES,
      required: true,
    },
    subject: {
      type: String,
      enum: Object.values(SUBJECTS),
      required: true,
    },
    originalTeacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StaffProfile",
      required: true,
    },
    substituteTeacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StaffProfile",
      required: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

substituteDutySchema.index({ date: 1, periodNumber: 1, classId: 1 }, { unique: true });
substituteDutySchema.index({ substituteTeacherId: 1, date: 1, periodNumber: 1 });

module.exports = mongoose.model("SubstituteDuty", substituteDutySchema);
