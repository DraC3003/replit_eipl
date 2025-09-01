// Migration script to update existing TestResult documents
// to use compound testValue structure
// Run this ONCE after deploying the new schema

const mongoose = require("mongoose");
require("dotenv").config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI);

const TestResult = require("./models/TestResult");

async function migrateTestResults() {
  try {
    console.log("🔄 Starting TestResult migration...");

    // Find all test results that still have simple number testValue
    const testResults = await TestResult.find({
      $or: [
        { "testValue.value": { $exists: false } }, // New compound structure doesn't exist
        { testValue: { $type: "number" } }, // testValue is still a number
      ],
    });

    console.log(`Found ${testResults.length} test results to migrate`);

    let migratedCount = 0;

    for (const result of testResults) {
      // Check if testValue is a simple number
      if (typeof result.testValue === "number") {
        const oldTestValue = result.testValue;
        const existingDeviceId = result.deviceId || null; // Capture existing deviceId if any

        // Update to compound structure
        result.testValue = {
          value: oldTestValue,
          deviceId: existingDeviceId,
        };

        // Remove the old deviceId field if it exists
        if (result.deviceId !== undefined) {
          result.deviceId = undefined;
        }

        await result.save();
        migratedCount++;

        console.log(
          `✅ Migrated result ID: ${
            result._id
          } - Value: ${oldTestValue} -> { value: ${oldTestValue}, deviceId: ${
            existingDeviceId || "null"
          } }`
        );
      }
    }

    console.log(
      `🎉 Migration completed! Migrated ${migratedCount} test results`
    );
    console.log(
      "📋 All test results now use compound testValue structure: { value: Number, deviceId: String|null }"
    );
  } catch (error) {
    console.error("❌ Migration failed:", error);
  } finally {
    mongoose.connection.close();
  }
}

// Run migration
if (require.main === module) {
  migrateTestResults();
}

module.exports = { migrateTestResults };
