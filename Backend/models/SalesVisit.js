const mongoose = require("mongoose");

const salesVisitSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, index: true },
    salesExecutive: { type: String, required: true, enum: ["Thanga Durai", "Thangadurai", "Vignesh"], index: true },
    clientName: { type: String, required: true, trim: true },
    contactPerson: { type: String, default: "", trim: true },
    contactNumber: { type: String, default: "", trim: true },
    email: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },
    city: { type: String, default: "", trim: true, index: true },
    googleMapUrl: { type: String, default: "", trim: true },
    businessType: { type: String, default: "", trim: true },
    businessTypeOther: { type: String, default: "", trim: true },
    businessName: { type: String, default: "", trim: true },
    areaLocality: { type: String, default: "", trim: true, index: true },
    locationLatitude: { type: String, default: "", trim: true },
    locationLongitude: { type: String, default: "", trim: true },
    locationDetails: { type: String, default: "", trim: true },
    leadStatus: {
      type: String,
      enum: ["New Lead", "Follow-up", "Interested", "Proposal Sent", "Converted", "Closed Won", "Not Interested"],
      default: "New Lead",
      index: true,
    },
    nextMeetingDate: { type: String, default: "", index: true },
    requirementDetails: { type: String, default: "", trim: true },
    meetingNotes: { type: String, default: "", trim: true },
    sourceBy: { type: String, default: "", trim: true },
    sourceByOther: { type: String, default: "", trim: true },
    photoPreview: { type: String, default: "" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("SalesVisit", salesVisitSchema);
