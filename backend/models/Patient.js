const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema(
  {
    patientId: {
      type: String,
      required: true,
      unique: true,
    },
    firstName: String,
    lastName: String,
    dateOfBirth: Date,
    age: Number,
    gender: {
      type: String,
      enum: ["Male", "Female", "Other", "Child", "Baby"],
    },
    phone: String,
    email: String,
    address: String,
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt
  }
);

module.exports = mongoose.model("Patient", patientSchema);
