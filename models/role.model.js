const mongoose = require("mongoose");
const PERMISSIONS = require("../config/permissions");

const roleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    permissions: {
      type: [String],
      enum: Object.values(PERMISSIONS),
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Role", roleSchema);
