const mongoose = require("mongoose");

const genderRangeSchema = new mongoose.Schema({
  gender: {
    type: String,
    enum: ["Male", "Female", "Other", "Child", "Baby"],
    required: true,
  },
  normalMin: { type: Number, required: true },
  normalMax: { type: Number, required: true },
  criticalLow: Number,
  criticalHigh: Number,
});

const testTypeSchema = new mongoose.Schema(
  {
    testName: {
      type: String,
      required: true,
      unique: true,
    },
    unit: String,

    // Keep existing fields for backward compatibility
    normalMin: Number,
    normalMax: Number,
    criticalLow: Number,
    criticalHigh: Number,

    // NEW: Gender-specific ranges
    genderSpecificRanges: [genderRangeSchema],

    // Flag to indicate if test uses gender-specific ranges
    useGenderSpecificRanges: {
      type: Boolean,
      default: false,
    },

    description: String,
    category: String,
    method: String,

    // Optional display name for full test name (for PDF, etc.)
    displayName: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("TestType", testTypeSchema);
