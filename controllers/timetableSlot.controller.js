const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const ApiResponse = require("../utils/apiResponse");
const TimetableSlot = require("../models/timetableSlot.model");
const StaffProfile = require("../models/staffProfile.model");
const CLASSES = require("../config/classes");
const SUBJECTS = require("../config/subjects");
const { DAYS_OF_WEEK, PERIODS } = require("../config/schedule");

const TEACHER_POPULATE = {
  path: "teacherId",
  select: "staffCode userId",
  populate: { path: "userId", select: "name" },
};

const getPeriodTimes = (periodNumber) => {
  const period = PERIODS.find((item) => item.periodNumber === periodNumber);
  if (!period) throw new ApiError(400, "Invalid period number");
  return { startTime: period.startTime, endTime: period.endTime };
};

const listDays = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, DAYS_OF_WEEK));
});

const listPeriods = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, PERIODS));
});

const listClassTimetable = asyncHandler(async (req, res) => {
  const { classId } = req.params;
  if (!CLASSES.includes(classId)) throw new ApiError(400, "Unknown class");

  const slots = await TimetableSlot.find({ classId }).populate(TEACHER_POPULATE);

  res.status(200).json(new ApiResponse(200, slots));
});

const listTeacherSchedule = asyncHandler(async (req, res) => {
  const { staffId } = req.params;

  const teacher = await StaffProfile.findById(staffId);
  if (!teacher) throw new ApiError(404, "Staff profile not found");

  const slots = await TimetableSlot.find({ teacherId: staffId });

  res.status(200).json(new ApiResponse(200, slots));
});

const getMySchedule = asyncHandler(async (req, res) => {
  const staffProfile = await StaffProfile.findOne({ userId: req.user._id });
  if (!staffProfile) {
    return res
      .status(200)
      .json(new ApiResponse(200, null, "No staff profile is linked to this account"));
  }

  const slots = await TimetableSlot.find({ teacherId: staffProfile._id });

  res.status(200).json(new ApiResponse(200, { staffProfile, slots }));
});

const listMasterSchedule = asyncHandler(async (req, res) => {
  const slots = await TimetableSlot.find().populate(TEACHER_POPULATE);

  res.status(200).json(new ApiResponse(200, slots));
});

const findEligibleTeachers = async ({ classId, subject, dayOfWeek, periodNumber, excludeSlotId }) => {
  const candidates = await StaffProfile.find({
    staffType: "TEACHING",
    qualifiedSubject: subject,
    assignedClasses: classId,
  }).populate("userId", "name");

  if (candidates.length === 0) return [];

  const busyQuery = {
    dayOfWeek,
    periodNumber,
    teacherId: { $in: candidates.map((candidate) => candidate._id) },
  };
  if (excludeSlotId) busyQuery._id = { $ne: excludeSlotId };

  const busySlots = await TimetableSlot.find(busyQuery).select("teacherId");
  const busyTeacherIds = new Set(busySlots.map((slot) => slot.teacherId.toString()));

  return candidates.filter((candidate) => !busyTeacherIds.has(candidate._id.toString()));
};

const listEligibleTeachers = asyncHandler(async (req, res) => {
  const { classId, subject, dayOfWeek, periodNumber, excludeSlotId } = req.query;

  if (!CLASSES.includes(classId)) throw new ApiError(400, "Unknown class");
  if (!Object.values(SUBJECTS).includes(subject)) throw new ApiError(400, "Unknown subject");
  if (!DAYS_OF_WEEK.includes(dayOfWeek)) throw new ApiError(400, "Unknown day");

  const teachers = await findEligibleTeachers({
    classId,
    subject,
    dayOfWeek,
    periodNumber: Number(periodNumber),
    excludeSlotId,
  });

  res.status(200).json(new ApiResponse(200, teachers));
});

const assignSlot = asyncHandler(async (req, res) => {
  const { classId, dayOfWeek, periodNumber, subject, teacherId } = req.body;

  if (!CLASSES.includes(classId)) throw new ApiError(400, "Unknown class");
  if (!DAYS_OF_WEEK.includes(dayOfWeek)) throw new ApiError(400, "Unknown day");
  if (!Object.values(SUBJECTS).includes(subject)) throw new ApiError(400, "Unknown subject");

  const period = Number(periodNumber);
  const { startTime, endTime } = getPeriodTimes(period);

  const teacher = await StaffProfile.findById(teacherId);
  if (!teacher) throw new ApiError(404, "Teacher not found");

  if (teacher.staffType !== "TEACHING") {
    throw new ApiError(400, "Only teaching staff can be scheduled");
  }
  if (teacher.qualifiedSubject !== subject) {
    throw new ApiError(400, "This teacher is not qualified in that subject");
  }
  if (!teacher.assignedClasses.includes(classId)) {
    throw new ApiError(400, "This teacher is not authorized to teach that class");
  }

  const existingSlot = await TimetableSlot.findOne({ classId, dayOfWeek, periodNumber: period });

  const conflict = await TimetableSlot.findOne({
    teacherId,
    dayOfWeek,
    periodNumber: period,
    ...(existingSlot ? { _id: { $ne: existingSlot._id } } : {}),
  });
  if (conflict) {
    throw new ApiError(409, "This teacher is already scheduled for another class at that time");
  }

  let slot;
  if (existingSlot) {
    existingSlot.subject = subject;
    existingSlot.teacherId = teacherId;
    existingSlot.startTime = startTime;
    existingSlot.endTime = endTime;
    slot = await existingSlot.save();
  } else {
    slot = await TimetableSlot.create({
      classId,
      dayOfWeek,
      periodNumber: period,
      startTime,
      endTime,
      subject,
      teacherId,
    });
  }

  await slot.populate(TEACHER_POPULATE);

  const statusCode = existingSlot ? 200 : 201;
  res.status(statusCode).json(new ApiResponse(statusCode, slot, "Timetable slot saved"));
});

const removeSlot = asyncHandler(async (req, res) => {
  const slot = await TimetableSlot.findByIdAndDelete(req.params.id);
  if (!slot) throw new ApiError(404, "Timetable slot not found");
  res.status(200).json(new ApiResponse(200, null, "Timetable slot cleared"));
});

const swapSlots = asyncHandler(async (req, res) => {
  const { slotIdA, slotIdB } = req.body;

  if (!slotIdA || !slotIdB || slotIdA === slotIdB) {
    throw new ApiError(400, "Two different slots are required to swap");
  }

  const [slotA, slotB] = await Promise.all([
    TimetableSlot.findById(slotIdA),
    TimetableSlot.findById(slotIdB),
  ]);
  if (!slotA || !slotB) throw new ApiError(404, "One or both timetable slots were not found");

  const validateForSlot = async (targetSlot, incomingSubject, incomingTeacherId) => {
    const teacher = await StaffProfile.findById(incomingTeacherId);
    if (!teacher) throw new ApiError(404, "Teacher not found");
    if (teacher.qualifiedSubject !== incomingSubject) {
      throw new ApiError(400, `${teacher.staffCode} is not qualified in ${incomingSubject}`);
    }
    if (!teacher.assignedClasses.includes(targetSlot.classId)) {
      throw new ApiError(400, `${teacher.staffCode} is not authorized to teach ${targetSlot.classId}`);
    }
    const conflict = await TimetableSlot.findOne({
      teacherId: incomingTeacherId,
      dayOfWeek: targetSlot.dayOfWeek,
      periodNumber: targetSlot.periodNumber,
      _id: { $nin: [slotA._id, slotB._id] },
    });
    if (conflict) {
      throw new ApiError(409, `${teacher.staffCode} is already scheduled at that time`);
    }
  };

  await validateForSlot(slotA, slotB.subject, slotB.teacherId);
  await validateForSlot(slotB, slotA.subject, slotA.teacherId);

  const originalSubjectA = slotA.subject;
  const originalTeacherIdA = slotA.teacherId;
  slotA.subject = slotB.subject;
  slotA.teacherId = slotB.teacherId;
  slotB.subject = originalSubjectA;
  slotB.teacherId = originalTeacherIdA;

  await slotA.save();
  await slotB.save();
  await Promise.all([slotA.populate(TEACHER_POPULATE), slotB.populate(TEACHER_POPULATE)]);

  res.status(200).json(new ApiResponse(200, { slotA, slotB }, "Periods swapped"));
});

module.exports = {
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
};
