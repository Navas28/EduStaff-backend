const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: String, // YYYY-MM-DD
      required: true,
    },
    checkInTime: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ["PRESENT", "LATE", "HALF_DAY", "ABSENT", "ON_LEAVE"],
      required: true,
    },
    location: {
      latitude: Number,
      longitude: Number,
      distanceFromSchoolMeters: Number,
    },
    markedBy: {
      type: String,
      enum: ["SELF", "ADMIN_OVERRIDE"],
      required: true,
    },
  },
  { timestamps: true }
);

attendanceSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("Attendance", attendanceSchema);
