const mongoose = require("mongoose");

const noticeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    priority: {
      type: String,
      enum: ["GENERAL", "IMPORTANT", "URGENT"],
      default: "GENERAL",
    },
    targetAudience: {
      type: String,
      enum: ["ALL_STAFF", "TEACHING_ONLY", "NON_TEACHING_ONLY"],
      default: "ALL_STAFF",
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notice", noticeSchema);
