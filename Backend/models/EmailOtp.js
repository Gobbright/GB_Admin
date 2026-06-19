const mongoose = require("mongoose");

const emailOtpSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, trim: true, uppercase: true, index: true },
    email: { type: String, required: true, trim: true, lowercase: true, index: true },
    emailType: { type: String, enum: ["primary", "personal", "office"], default: "primary", index: true },
    otpHash: { type: String, required: true },
    purpose: { type: String, enum: ["email_verify"], default: "email_verify", index: true },
    attempts: { type: Number, default: 0 },
    verifiedAt: Date,
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true },
);

module.exports = mongoose.model("EmailOtp", emailOtpSchema);
