const mongoose = require("mongoose");

// Sub-schema for compound testValue object
const testValueSchema = new mongoose.Schema(
  {
    value: {
      type: Number,
      required: true,
    },
    deviceId: {
      type: String,
      required: false,
      default: null,
    },
  },
  { _id: false }
); // Disable _id for sub-document

const testResultSchema = new mongoose.Schema(
  {
    patientId: {
      type: String,
      required: true,
      ref: "Patient",
    },
    testTypeId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "TestType",
    },
    testValue: {
      type: testValueSchema,
      required: true,
    },
    testDate: {
      type: Date,
      default: Date.now,
    },
    labTechnician: String,
    notes: String,
    status: {
      type: String,
      enum: ["normal", "high", "low", "critical_high", "critical_low"],
      default: "normal",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("TestResult", testResultSchema);
