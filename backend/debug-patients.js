// Quick test script to check patient data
// Run this in backend directory: node debug-patients.js

const mongoose = require("mongoose");
require("dotenv").config();
const Patient = require("./models/Patient");

async function debugPatients() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    const patients = await Patient.find();
    console.log(`\n👥 Found ${patients.length} patients:\n`);

    patients.forEach((patient, index) => {
      console.log(
        `${index + 1}. ${patient.firstName} ${patient.lastName} (ID: ${
          patient.patientId
        })`
      );
      console.log(`   Gender: ${patient.gender || "not specified"}`);
      console.log(`   Age: ${patient.age || "not specified"}`);
      console.log("---");
    });
  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    mongoose.connection.close();
  }
}

debugPatients();
