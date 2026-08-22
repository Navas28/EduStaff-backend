const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const ApiResponse = require("../utils/apiResponse");
const Notice = require("../models/notice.model");
const StaffProfile = require("../models/staffProfile.model");

const toBoolean = (value) => value === true || value === "true";

// Super Admin sees everything; everyone else sees ALL_STAFF plus whichever audience matches
// their StaffProfile.staffType (or just ALL_STAFF if they have no profile).
const resolveAudiences = async (user) => {
  if (user.isSuperAdmin) return null;

  const profile = await StaffProfile.findOne({ userId: user._id });
  const audiences = ["ALL_STAFF"];
  if (profile?.staffType === "TEACHING") audiences.push("TEACHING_ONLY");
  if (profile?.staffType === "NON_TEACHING") audiences.push("NON_TEACHING_ONLY");
  return audiences;
};

const createNotice = asyncHandler(async (req, res) => {
  const {
    title,
    content,
    priority = "GENERAL",
    targetAudience = "ALL_STAFF",
    isPinned,
    expiresAt,
  } = req.body;

  if (!title || !title.trim()) throw new ApiError(400, "Title is required");
  if (!content || !content.trim()) throw new ApiError(400, "Content is required");

  const notice = await Notice.create({
    title: title.trim(),
    content: content.trim(),
    priority,
    targetAudience,
    isPinned: toBoolean(isPinned),
    expiresAt: expiresAt || null,
    authorId: req.user._id,
  });

  res.status(201).json(new ApiResponse(201, notice, "Notice published"));
});

const listFeed = asyncHandler(async (req, res) => {
  const audiences = await resolveAudiences(req.user);

  const query = { $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] };
  if (audiences) query.targetAudience = { $in: audiences };

  const notices = await Notice.find(query)
    .populate("authorId", "name")
    .sort({ isPinned: -1, createdAt: -1 });

  const sinceSessionStart = req.user.previousLoginAt;
  const feed = notices.map((notice) => ({
    ...notice.toObject(),
    isUnread: sinceSessionStart ? notice.createdAt > sinceSessionStart : true,
  }));

  res.status(200).json(new ApiResponse(200, feed));
});

const listAllNotices = asyncHandler(async (req, res) => {
  const notices = await Notice.find().populate("authorId", "name").sort({ createdAt: -1 });
  res.status(200).json(new ApiResponse(200, notices));
});

const updateNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) throw new ApiError(404, "Notice not found");

  const { title, content, priority, targetAudience, isPinned, expiresAt } = req.body;

  if (title !== undefined) notice.title = title.trim();
  if (content !== undefined) notice.content = content.trim();
  if (priority !== undefined) notice.priority = priority;
  if (targetAudience !== undefined) notice.targetAudience = targetAudience;
  if (isPinned !== undefined) notice.isPinned = toBoolean(isPinned);
  if (expiresAt !== undefined) notice.expiresAt = expiresAt || null;

  await notice.save();

  res.status(200).json(new ApiResponse(200, notice, "Notice updated"));
});

const deleteNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findByIdAndDelete(req.params.id);
  if (!notice) throw new ApiError(404, "Notice not found");

  res.status(200).json(new ApiResponse(200, null, "Notice deleted"));
});

module.exports = {
  createNotice,
  listFeed,
  listAllNotices,
  updateNotice,
  deleteNotice,
};
