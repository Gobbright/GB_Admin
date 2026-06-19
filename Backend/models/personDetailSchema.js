const mongoose = require("mongoose");

const personDetailSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, trim: true, uppercase: true, index: true },
    employeeId: { type: String, default: "", trim: true, uppercase: true, index: true },
    name: { type: String, required: true, trim: true },
    roleTitle: { type: String, required: true, trim: true },
    accessLevel: { type: Number, required: true, enum: [1, 2, 3, 4], index: true },
    department: { type: String, default: "", trim: true },
    team: { type: String, default: "", trim: true },
    email: { type: String, default: "", trim: true, lowercase: true },
    emailVerified: { type: Boolean, default: false },
    mobile: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },
    joiningDate: { type: Date },
    salary: { type: Number, default: 0 },
    profileImage: { type: String, default: "" },
    componentFolder: { type: String, required: true, trim: true },
    access: { type: [String], default: [] },
    sections: { type: [String], default: [] },
    documents: {
      type: [
        {
          title: { type: String, required: true, trim: true },
          fileUrl: { type: String, default: "", trim: true },
          notes: { type: String, default: "", trim: true },
          uploadedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    personalDetails: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
  },
  { timestamps: true },
);

module.exports = personDetailSchema;
