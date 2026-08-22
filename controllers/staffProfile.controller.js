const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const ApiResponse = require("../utils/apiResponse");
const StaffProfile = require("../models/staffProfile.model");
const User = require("../models/user.model");
const CLASSES = require("../config/classes");
const SUBJECTS = require("../config/subjects");

const generateStaffCode = async () => {
  const lastProfile = await StaffProfile.findOne().sort({ staffCode: -1 });
  const lastNumber = lastProfile ? parseInt(lastProfile.staffCode.split("-")[1], 10) : 0;
  return `STF-${String(lastNumber + 1).padStart(3, "0")}`;
};

const listClasses = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, CLASSES));
});

const listSubjects = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, Object.values(SUBJECTS)));
});

const createStaffProfile = asyncHandler(async (req, res) => {
  const {
    userId,
    staffType,
    designation,
    phone,
    emergencyContact,
    gender,
    dob,
    joiningDate,
    qualification,
    avatarUrl,
  } = req.body;

  if (!userId || !staffType || !designation || !phone || !gender || !dob || !joiningDate) {
    throw new ApiError(400, "Missing required staff profile fields");
  }

  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, "Staff account not found");

  const existingProfile = await StaffProfile.findOne({ userId });
  if (existingProfile) {
    throw new ApiError(409, "This account already has a staff profile");
  }

  const staffCode = await generateStaffCode();

  const profile = await StaffProfile.create({
    userId,
    staffCode,
    staffType,
    designation,
    phone,
    emergencyContact,
    gender,
    dob,
    joiningDate,
    qualification,
    avatarUrl,
  });

  res.status(201).json(new ApiResponse(201, profile, "Staff profile created"));
});

const listStaffProfiles = asyncHandler(async (req, res) => {
  const { search, staffType, subject, status } = req.query;

  const query = {};
  if (staffType) query.staffType = staffType;
  if (subject) query.qualifiedSubject = subject;

  let profiles = await StaffProfile.find(query)
    .populate("userId", "name email status")
    .sort({ createdAt: -1 });

  if (status) {
    profiles = profiles.filter((profile) => profile.userId?.status === status);
  }

  if (search) {
    const regex = new RegExp(search, "i");
    profiles = profiles.filter(
      (profile) =>
        regex.test(profile.staffCode) ||
        regex.test(profile.phone) ||
        regex.test(profile.userId?.name || "")
    );
  }

  res.status(200).json(new ApiResponse(200, profiles));
});

const getStaffProfileById = asyncHandler(async (req, res) => {
  const profile = await StaffProfile.findById(req.params.id).populate({
    path: "userId",
    select: "name email status roleId",
    populate: { path: "roleId" },
  });
  if (!profile) throw new ApiError(404, "Staff profile not found");
  res.status(200).json(new ApiResponse(200, profile));
});

const updateStaffProfile = asyncHandler(async (req, res) => {
  const { designation, phone, emergencyContact, gender, dob, joiningDate, qualification, avatarUrl } =
    req.body;

  const profile = await StaffProfile.findByIdAndUpdate(
    req.params.id,
    { designation, phone, emergencyContact, gender, dob, joiningDate, qualification, avatarUrl },
    { new: true, runValidators: true }
  ).populate("userId", "name email status");

  if (!profile) throw new ApiError(404, "Staff profile not found");

  res.status(200).json(new ApiResponse(200, profile, "Staff profile updated"));
});

const allocateTeachingDetails = asyncHandler(async (req, res) => {
  const { qualifiedSubject, assignedClasses = [] } = req.body;

  const profile = await StaffProfile.findById(req.params.id);
  if (!profile) throw new ApiError(404, "Staff profile not found");

  if (profile.staffType !== "TEACHING") {
    throw new ApiError(400, "Only teaching staff can be assigned a subject and classes");
  }

  if (!qualifiedSubject || !Object.values(SUBJECTS).includes(qualifiedSubject)) {
    throw new ApiError(400, "A valid qualified subject is required");
  }

  const invalidClasses = assignedClasses.filter((classId) => !CLASSES.includes(classId));
  if (invalidClasses.length > 0) {
    throw new ApiError(400, `Unknown classes: ${invalidClasses.join(", ")}`);
  }

  if (profile.classTeacherOf && !assignedClasses.includes(profile.classTeacherOf)) {
    throw new ApiError(
      400,
      `Remove the class-teacher assignment for ${profile.classTeacherOf} before unassigning that class`
    );
  }

  profile.qualifiedSubject = qualifiedSubject;
  profile.assignedClasses = assignedClasses;
  await profile.save();
  await profile.populate("userId", "name email status");

  res.status(200).json(new ApiResponse(200, profile, "Teaching allocation updated"));
});

const assignClassTeacher = asyncHandler(async (req, res) => {
  const { classId } = req.body;

  const profile = await StaffProfile.findById(req.params.id);
  if (!profile) throw new ApiError(404, "Staff profile not found");

  if (profile.staffType !== "TEACHING") {
    throw new ApiError(400, "Only teaching staff can be a class teacher");
  }

  if (!classId) {
    profile.classTeacherOf = null;
    await profile.save();
    await profile.populate("userId", "name email status");
    return res
      .status(200)
      .json(new ApiResponse(200, profile, "Class-teacher assignment removed"));
  }

  if (!CLASSES.includes(classId)) {
    throw new ApiError(400, "Unknown class");
  }

  if (!profile.assignedClasses.includes(classId)) {
    throw new ApiError(400, "This teacher is not authorized to teach that class yet");
  }

  if (profile.classTeacherOf && profile.classTeacherOf !== classId) {
    throw new ApiError(400, "Remove this teacher's existing class-teacher assignment first");
  }

  const existingClassTeacher = await StaffProfile.findOne({
    classTeacherOf: classId,
    _id: { $ne: profile._id },
  });
  if (existingClassTeacher) {
    throw new ApiError(409, `${classId} already has a class teacher`);
  }

  profile.classTeacherOf = classId;
  await profile.save();
  await profile.populate("userId", "name email status");

  res.status(200).json(new ApiResponse(200, profile, "Class teacher assigned"));
});

const setSalaryStructure = asyncHandler(async (req, res) => {
  const { baseSalary, allowances = [], deductions = [] } = req.body;

  if (typeof baseSalary !== "number" || baseSalary < 0) {
    throw new ApiError(400, "A valid base salary is required");
  }

  const validateLineItems = (items, label) => {
    for (const item of items) {
      if (!item.title || typeof item.amount !== "number" || item.amount < 0) {
        throw new ApiError(400, `Each ${label} needs a title and a non-negative amount`);
      }
    }
  };
  validateLineItems(allowances, "allowance");
  validateLineItems(deductions, "deduction");

  const profile = await StaffProfile.findByIdAndUpdate(
    req.params.id,
    { salaryStructure: { baseSalary, allowances, deductions } },
    { new: true, runValidators: true }
  ).populate("userId", "name email status");

  if (!profile) throw new ApiError(404, "Staff profile not found");

  res.status(200).json(new ApiResponse(200, profile, "Salary structure updated"));
});

module.exports = {
  listClasses,
  listSubjects,
  createStaffProfile,
  listStaffProfiles,
  getStaffProfileById,
  updateStaffProfile,
  allocateTeachingDetails,
  assignClassTeacher,
  setSalaryStructure,
};
