const mongoose = require("mongoose");

const employeeSchema = new mongoose.Schema({
  employeeId:  { type: String, required: true, unique: true },
  name:        { type: String, required: true },
  position:    { type: String, required: true },
  password:    { type: String, required: true },
  /* Role & Level Classification */
  role:        { type: String, enum: ["senior", "junior"], required: true },
  level:       { type: Number, enum: [1, 2, 3, 4, 5], required: true },
  /* Extended fields */
  mobile:      { type: String, default: "" },
  phone:       { type: String, default: "" },
  email:       { type: String, default: "" },
  emailVerified: { type: Boolean, default: false },
  personalEmail: { type: String, default: "", trim: true, lowercase: true },
  personalEmailVerified: { type: Boolean, default: false },
  officeEmail: { type: String, default: "", trim: true, lowercase: true },
  officeEmailVerified: { type: Boolean, default: false },
  department:  { type: String, default: "" },
  designation: { type: String, default: "" },
  bde:         { type: String, default: "" },
  joiningDate: { type: Date },
  salary:      { type: Number, default: 0 },
  address:     { type: String, default: "" },
  status:      { type: String, enum: ["active", "inactive"], default: "active" },
  /* Profile Photo URL for uploaded images */
  profilePhotoUrl: { type: String, default: "" },
  /* User-specific folder & preferences */
  userFolderId: { type: String, unique: true, sparse: true },
  /* Rate/State tracking */
  rateState:   { type: String, enum: ["draft", "submitted", "approved", "rejected"], default: "draft" },
  createdState: { type: String, enum: ["create", "state", "created"], default: "create" },
}, { timestamps: true });

module.exports = mongoose.model("Employee", employeeSchema);
