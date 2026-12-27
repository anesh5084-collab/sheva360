"use strict";

const mongoose = require("mongoose");

const contactSchema = new mongoose.Schema({
  state: { type: String, required: true, trim: true, maxlength: 80 },
  district: { type: String, required: true, trim: true, maxlength: 80 },
  policeStation: { type: String, required: true, trim: true, maxlength: 120 },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  designation: { type: String, required: true, trim: true, maxlength: 100 },
  batchNumber: { type: String, trim: true, maxlength: 40, default: "" },
  mobile: { type: String, required: true, trim: true, match: /^[0-9]{10}$/ },
  status: { type: String, enum: ["pending", "approved"], default: "pending", index: true },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  approvedAt: { type: Date, default: null },
  clientRequestId: { type: String, trim: true, maxlength: 100, sparse: true, unique: true },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

contactSchema.index({ state: 1, district: 1, policeStation: 1, status: 1 });
contactSchema.index({ mobile: 1, status: 1 });

module.exports = mongoose.model("Contact", contactSchema);
