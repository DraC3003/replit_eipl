// Quick test script to check test type structure
// Run this in backend directory: node debug-test-types.js

const mongoose = require("mongoose");
require("dotenv").config();
const TestType = require("./models/TestType");

async function debugTestTypes() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    const testTypes = await TestType.find();
    console.log(`\n📊 Found ${testTypes.length} test types:\n`);

    testTypes.forEach((testType, index) => {
      console.log(`${index + 1}. ${testType.testName}`);
      console.log(
        `   useGenderSpecificRanges: ${testType.useGenderSpecificRanges}`
      );
      console.log(`   genderSpecificRanges:`, testType.genderSpecificRanges);
      console.log(
        `   General ranges: min=${testType.normalMin}, max=${testType.normalMax}`
      );
      console.log(
        `   Critical ranges: low=${testType.criticalLow}, high=${testType.criticalHigh}`
      );
      console.log(`   Unit: ${testType.unit || "none"}`);
      console.log("---");
    });
  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    mongoose.connection.close();
  }
}

debugTestTypes();
