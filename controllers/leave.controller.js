const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const ApiResponse = require("../utils/apiResponse");
const LeaveRequest = require("../models/leaveRequest.model");
const SubstituteDuty = require("../models/substituteDuty.model");
const TimetableSlot = require("../models/timetableSlot.model");
const StaffProfile = require("../models/staffProfile.model");
const { dateStringToDayOfWeek, formatLocalDate } = require("../utils/time");

const LEAVE_TYPES = ["SICK", "CASUAL", "EMERGENCY"];

const SUBSTITUTE_POPULATE = {
  path: "substituteTeacherId",
  select: "staffCode userId",
  populate: { path: "userId", select: "name" },
};

const applyLeave = asyncHandler(async (req, res) => {
  const { leaveType, startDate, endDate, reason } = req.body;

  if (!LEAVE_TYPES.includes(leaveType)) throw new ApiError(400, "Unknown leave type");
  if (!startDate || !endDate) throw new ApiError(400, "Start and end date are required");
  if (startDate > endDate) throw new ApiError(400, "Start date must be before end date");
  if (!reason || !reason.trim()) throw new ApiError(400, "A reason is required");

  const leave = await LeaveRequest.create({
    userId: req.user._id,
    leaveType,
    startDate,
    endDate,
    reason: reason.trim(),
  });

  res.status(201).json(new ApiResponse(201, leave, "Leave request submitted"));
});

const listMyLeaves = asyncHandler(async (req, res) => {
  const leaves = await LeaveRequest.find({ userId: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json(new ApiResponse(200, leaves));
});

const listLeaves = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const query = {};
  if (status) query.status = status;

  const leaves = await LeaveRequest.find(query)
    .populate("userId", "name email")
    .sort({ createdAt: -1 });

  res.status(200).json(new ApiResponse(200, leaves));
});

const approveLeave = asyncHandler(async (req, res) => {
  const leave = await LeaveRequest.findById(req.params.id);
  if (!leave) throw new ApiError(404, "Leave request not found");
  if (leave.status !== "PENDING") {
    throw new ApiError(400, "Only pending leave requests can be approved");
  }

  leave.status = "APPROVED";
  leave.reviewedBy = req.user._id;
  leave.reviewedAt = new Date();
  await leave.save();

  res.status(200).json(new ApiResponse(200, leave, "Leave approved"));
});

const rejectLeave = asyncHandler(async (req, res) => {
  const { rejectionReason } = req.body;
  if (!rejectionReason || !rejectionReason.trim()) {
    throw new ApiError(400, "A rejection reason is required");
  }

  const leave = await LeaveRequest.findById(req.params.id);
  if (!leave) throw new ApiError(404, "Leave request not found");
  if (leave.status !== "PENDING") {
    throw new ApiError(400, "Only pending leave requests can be rejected");
  }

  leave.status = "REJECTED";
  leave.rejectionReason = rejectionReason.trim();
  leave.reviewedBy = req.user._id;
  leave.reviewedAt = new Date();
  await leave.save();

  res.status(200).json(new ApiResponse(200, leave, "Leave rejected"));
});

const enumerateWorkingDays = (startDate, endDate) => {
  const days = [];
  const cursor = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);

  while (cursor <= end) {
    const iso = formatLocalDate(cursor);
    const dayOfWeek = dateStringToDayOfWeek(iso);
    if (dayOfWeek !== "SATURDAY" && dayOfWeek !== "SUNDAY") {
      days.push({ date: iso, dayOfWeek });
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return days;
};

const getSubstitutePlan = asyncHandler(async (req, res) => {
  const leave = await LeaveRequest.findById(req.params.id);
  if (!leave) throw new ApiError(404, "Leave request not found");
  if (leave.status !== "APPROVED") {
    throw new ApiError(400, "Substitute planning is only available for approved leaves");
  }

  const teacherProfile = await StaffProfile.findOne({
    userId: leave.userId,
    staffType: "TEACHING",
  });
  if (!teacherProfile) {
    return res.status(200).json(new ApiResponse(200, []));
  }

  const workingDays = enumerateWorkingDays(leave.startDate, leave.endDate);
  const plan = [];

  for (const { date, dayOfWeek } of workingDays) {
    const slots = await TimetableSlot.find({ teacherId: teacherProfile._id, dayOfWeek }).sort({
      periodNumber: 1,
    });

    for (const slot of slots) {
      const existingDuty = await SubstituteDuty.findOne({
        date,
        periodNumber: slot.periodNumber,
        classId: slot.classId,
      }).populate(SUBSTITUTE_POPULATE);

      const busyTeacherSlots = await TimetableSlot.find({
        dayOfWeek,
        periodNumber: slot.periodNumber,
      }).select("teacherId");
      const busyDuties = await SubstituteDuty.find({
        date,
        periodNumber: slot.periodNumber,
      }).select("substituteTeacherId");

      const busyIds = new Set([
        ...busyTeacherSlots.map((busySlot) => busySlot.teacherId.toString()),
        ...busyDuties.map((duty) => duty.substituteTeacherId.toString()),
        teacherProfile._id.toString(),
      ]);

      const candidates = await StaffProfile.find({
        staffType: "TEACHING",
        _id: { $nin: Array.from(busyIds) },
      }).populate("userId", "name");

      const rankedCandidates = candidates
        .map((candidate) => ({
          _id: candidate._id,
          staffCode: candidate.staffCode,
          name: candidate.userId?.name,
          qualifiedSubject: candidate.qualifiedSubject,
          subjectMatch: candidate.qualifiedSubject === slot.subject,
        }))
        .sort((a, b) => Number(b.subjectMatch) - Number(a.subjectMatch));

      plan.push({
        date,
        dayOfWeek,
        periodNumber: slot.periodNumber,
        classId: slot.classId,
        subject: slot.subject,
        originalTeacherId: teacherProfile._id,
        existingDuty,
        candidates: rankedCandidates,
      });
    }
  }

  res.status(200).json(new ApiResponse(200, plan));
});

const assignSubstitute = asyncHandler(async (req, res) => {
  const { date, periodNumber, classId, substituteTeacherId } = req.body;

  const leave = await LeaveRequest.findById(req.params.id);
  if (!leave) throw new ApiError(404, "Leave request not found");
  if (leave.status !== "APPROVED") throw new ApiError(400, "This leave is not approved");
  if (date < leave.startDate || date > leave.endDate) {
    throw new ApiError(400, "That date is outside the approved leave range");
  }

  const teacherProfile = await StaffProfile.findOne({ userId: leave.userId });
  if (!teacherProfile) throw new ApiError(404, "Staff profile not found for this leave");

  const dayOfWeek = dateStringToDayOfWeek(date);
  const originalSlot = await TimetableSlot.findOne({
    teacherId: teacherProfile._id,
    dayOfWeek,
    periodNumber,
    classId,
  });
  if (!originalSlot) {
    throw new ApiError(404, "No scheduled period found for that class/day/period");
  }

  const substitute = await StaffProfile.findById(substituteTeacherId);
  if (!substitute) throw new ApiError(404, "Substitute teacher not found");
  if (substitute.staffType !== "TEACHING") {
    throw new ApiError(400, "Only teaching staff can cover a class");
  }
  if (substitute._id.equals(teacherProfile._id)) {
    throw new ApiError(400, "The substitute cannot be the teacher who is on leave");
  }

  const existingDuty = await SubstituteDuty.findOne({ date, periodNumber, classId });

  const conflictAsTeacher = await TimetableSlot.findOne({
    teacherId: substitute._id,
    dayOfWeek,
    periodNumber,
  });
  if (conflictAsTeacher) {
    throw new ApiError(409, "This teacher already has a class scheduled at that time");
  }

  const conflictAsSubstitute = await SubstituteDuty.findOne({
    substituteTeacherId: substitute._id,
    date,
    periodNumber,
    ...(existingDuty ? { _id: { $ne: existingDuty._id } } : {}),
  });
  if (conflictAsSubstitute) {
    throw new ApiError(409, "This teacher is already covering another class at that time");
  }

  let duty;
  if (existingDuty) {
    existingDuty.substituteTeacherId = substitute._id;
    existingDuty.assignedBy = req.user._id;
    duty = await existingDuty.save();
  } else {
    duty = await SubstituteDuty.create({
      leaveRequestId: leave._id,
      date,
      periodNumber,
      classId,
      subject: originalSlot.subject,
      originalTeacherId: teacherProfile._id,
      substituteTeacherId: substitute._id,
      assignedBy: req.user._id,
    });
  }

  await duty.populate(SUBSTITUTE_POPULATE);

  const statusCode = existingDuty ? 200 : 201;
  res.status(statusCode).json(new ApiResponse(statusCode, duty, "Substitute assigned"));
});

const removeSubstitute = asyncHandler(async (req, res) => {
  const duty = await SubstituteDuty.findByIdAndDelete(req.params.id);
  if (!duty) throw new ApiError(404, "Substitute duty not found");
  res.status(200).json(new ApiResponse(200, null, "Substitute duty removed"));
});

const getMySubstituteDuties = asyncHandler(async (req, res) => {
  const staffProfile = await StaffProfile.findOne({ userId: req.user._id });
  if (!staffProfile) {
    return res.status(200).json(new ApiResponse(200, []));
  }

  const duties = await SubstituteDuty.find({ substituteTeacherId: staffProfile._id })
    .populate({
      path: "originalTeacherId",
      select: "staffCode userId",
      populate: { path: "userId", select: "name" },
    })
    .sort({ date: 1, periodNumber: 1 });

  res.status(200).json(new ApiResponse(200, duties));
});

module.exports = {
  applyLeave,
  listMyLeaves,
  listLeaves,
  approveLeave,
  rejectLeave,
  getSubstitutePlan,
  assignSubstitute,
  removeSubstitute,
  getMySubstituteDuties,
};
