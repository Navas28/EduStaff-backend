const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const ApiResponse = require("../utils/apiResponse");
const Attendance = require("../models/attendance.model");
const User = require("../models/user.model");
const haversineDistanceMeters = require("../utils/geo");
const { SCHOOL_LOCATION, GEOFENCE_RADIUS_METERS } = require("../config/school");
const ATTENDANCE_WINDOWS = require("../config/attendanceWindows");
const { timeStringToMinutes, nowMinutes, todayDateString } = require("../utils/time");

const resolveStatusForNow = () => {
  const current = nowMinutes();
  const morningStart = timeStringToMinutes(ATTENDANCE_WINDOWS.MORNING_START);
  const lateStart = timeStringToMinutes(ATTENDANCE_WINDOWS.MORNING_LATE_START);
  const lockStart = timeStringToMinutes(ATTENDANCE_WINDOWS.MORNING_LOCK_START);
  const afternoonStart = timeStringToMinutes(ATTENDANCE_WINDOWS.AFTERNOON_START);
  const afternoonEnd = timeStringToMinutes(ATTENDANCE_WINDOWS.AFTERNOON_END);

  if (current < morningStart) {
    throw new ApiError(400, "Check-in opens at 9:30 AM");
  }
  if (current < lateStart) return "PRESENT";
  if (current < lockStart) return "LATE";
  if (current < afternoonStart) {
    throw new ApiError(423, "Check-in is closed until the afternoon window (1:00 PM–2:00 PM)");
  }
  if (current < afternoonEnd) return "HALF_DAY";
  throw new ApiError(423, "The check-in window has closed for today");
};

const checkIn = asyncHandler(async (req, res) => {
  const { latitude, longitude } = req.body;

  if (typeof latitude !== "number" || typeof longitude !== "number") {
    throw new ApiError(400, "Device location is required to mark attendance");
  }

  const date = todayDateString();

  const existing = await Attendance.findOne({ userId: req.user._id, date });
  if (existing) {
    throw new ApiError(409, "Attendance is already marked for today");
  }

  const distanceFromSchoolMeters = haversineDistanceMeters(
    latitude,
    longitude,
    SCHOOL_LOCATION.latitude,
    SCHOOL_LOCATION.longitude
  );

  if (distanceFromSchoolMeters > GEOFENCE_RADIUS_METERS) {
    throw new ApiError(400, "You must be on the school campus to mark attendance");
  }

  const status = resolveStatusForNow();

  const attendance = await Attendance.create({
    userId: req.user._id,
    date,
    checkInTime: new Date(),
    status,
    location: { latitude, longitude, distanceFromSchoolMeters },
    markedBy: "SELF",
  });

  res.status(201).json(new ApiResponse(201, attendance, "Attendance marked"));
});

const getMyAttendance = asyncHandler(async (req, res) => {
  const { month, year } = req.query;

  const query = { userId: req.user._id };
  if (month && year) {
    const prefix = `${year}-${String(month).padStart(2, "0")}`;
    query.date = { $regex: `^${prefix}` };
  }

  const records = await Attendance.find(query).sort({ date: -1 });
  res.status(200).json(new ApiResponse(200, records));
});

const listDailyAttendance = asyncHandler(async (req, res) => {
  const date = req.query.date || todayDateString();

  const [activeUsers, records] = await Promise.all([
    User.find({ status: "ACTIVE" }).select("name email"),
    Attendance.find({ date }),
  ]);

  const recordMap = new Map(records.map((record) => [record.userId.toString(), record]));

  const today = todayDateString();
  const afternoonEnd = timeStringToMinutes(ATTENDANCE_WINDOWS.AFTERNOON_END);
  const isPastCutoff = date < today || (date === today && nowMinutes() >= afternoonEnd);

  const results = activeUsers.map((user) => {
    const record = recordMap.get(user._id.toString());
    if (record) {
      return { user, status: record.status, record };
    }
    return { user, status: isPastCutoff ? "ABSENT" : "NOT_MARKED", record: null };
  });

  res.status(200).json(new ApiResponse(200, results));
});

const VALID_STATUSES = ["PRESENT", "LATE", "HALF_DAY", "ABSENT", "ON_LEAVE"];

const overrideAttendance = asyncHandler(async (req, res) => {
  const { userId, date, status, checkInTime } = req.body;

  if (!userId || !date || !VALID_STATUSES.includes(status)) {
    throw new ApiError(400, "userId, date, and a valid status are required");
  }

  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, "Staff account not found");

  const attendance = await Attendance.findOneAndUpdate(
    { userId, date },
    {
      $set: {
        status,
        checkInTime: checkInTime ? new Date(checkInTime) : null,
        markedBy: "ADMIN_OVERRIDE",
      },
      $unset: { location: "" },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  res.status(200).json(new ApiResponse(200, attendance, "Attendance updated"));
});

module.exports = { checkIn, getMyAttendance, listDailyAttendance, overrideAttendance };
