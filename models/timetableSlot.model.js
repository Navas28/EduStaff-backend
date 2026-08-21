const mongoose = require("mongoose");
const CLASSES = require("../config/classes");
const SUBJECTS = require("../config/subjects");
const { DAYS_OF_WEEK } = require("../config/schedule");

const timetableSlotSchema = new mongoose.Schema(
  {
    classId: {
      type: String,
      enum: CLASSES,
      required: true,
    },
    dayOfWeek: {
      type: String,
      enum: DAYS_OF_WEEK,
      required: true,
    },
    periodNumber: {
      type: Number,
      enum: [1, 2, 3, 4, 5],
      required: true,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
    subject: {
      type: String,
      enum: Object.values(SUBJECTS),
      required: true,
    },
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "StaffProfile",
      required: true,
    },
  },
  { timestamps: true }
);

timetableSlotSchema.index({ classId: 1, dayOfWeek: 1, periodNumber: 1 }, { unique: true });
timetableSlotSchema.index({ teacherId: 1, dayOfWeek: 1, periodNumber: 1 });

module.exports = mongoose.model("TimetableSlot", timetableSlotSchema);
