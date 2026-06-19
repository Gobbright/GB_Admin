const mongoose = require("mongoose");

const userAccountSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, trim: true, uppercase: true },
    employeeId: { type: String, default: "", trim: true, uppercase: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: "", trim: true, lowercase: true },
    emailVerified: { type: Boolean, default: false },
    personalEmail: { type: String, default: "", trim: true, lowercase: true },
    personalEmailVerified: { type: Boolean, default: false },
    officeEmail: { type: String, default: "", trim: true, lowercase: true },
    officeEmailVerified: { type: Boolean, default: false },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["super_admin", "admin", "employee"],
      required: true,
      index: true,
    },
    adminType: {
      type: String,
      enum: ["manager", "hr", "administrative", "admin", ""],
      default: "",
    },
    department: { type: String, default: "", trim: true },
    team: { type: String, default: "", trim: true },
    folder: { type: String, default: "", trim: true },
    profileImage: { type: String, default: "" },
    category: { type: Number, enum: [1, 2, 3, 4], index: true },
    reportsTo: { type: String, default: "", trim: true, uppercase: true },
    permissions: { type: [String], default: [] },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

module.exports = mongoose.model("UserAccount", userAccountSchema);
