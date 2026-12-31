const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 50,
      index: true
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: ["administration", "admin", "sho", "reader", "hcm", "user"],
      required: true
    },
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    shoId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    state: { type: String, trim: true, maxlength: 100, default: "" },
    district: { type: String, trim: true, maxlength: 100, default: "" },
    policeStation: { type: String, trim: true, maxlength: 120, default: "" },
    approvalStatus: { type: String, enum: ["pending", "approved", "rejected"], default: "approved", index: true },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    rejectedReason: { type: String, trim: true, maxlength: 300, default: "" },
    mustChangePassword: { type: Boolean, default: false },
    fullName: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 20,
      default: ""
    },
    // Spreadsheet metadata only; Pending Tracker records remain in Google Sheets.
    pendingTrackerSheets: {
      type: [{ fileId: { type: String, required: true }, name: { type: String, default: "" }, canEdit: { type: Boolean, default: false }, addedAt: { type: Date, default: Date.now } }],
      default: []
    },
    pendingTrackerSelectedSheetId: { type: String, default: null },
    // User-specific Pending Tracker dashboard layouts and custom metric boxes.
    pendingDashboardConfigs: {
      type: [{
        moduleId: { type: String, required: true, maxlength: 100 },
        configs: { type: [mongoose.Schema.Types.Mixed], default: [] },
        updatedAt: { type: Date, default: Date.now }
      }],
      default: []
    },
    profileMessage: { type: String, trim: true, maxlength: 2000, default: "" },
    profileMessageUpdatedAt: { type: Date, default: null },
    profileThought: { type: String, trim: true, maxlength: 2000, default: "" },
    profileThoughtUpdatedAt: { type: Date, default: null },
    expertise: { type: String, trim: true, maxlength: 1200, default: "" },
    isActive: {
      type: Boolean,
      default: true
    },
    // Location sharing is OFF until an authorized admin enables it.
    allowedForMap: {
      type: Boolean,
      default: false
    },
    location: {
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
      place: { type: String, maxlength: 120 },
      updatedAt: { type: Date }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
