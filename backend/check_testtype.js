const mongoose = require("mongoose");
require("dotenv").config();
const TestType = require("./models/TestType");

mongoose
  .connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log("Connected to MongoDB");
    const testTypes = await TestType.find({ testName: "Hemoglobin" });
    console.log("Hemoglobin TestType data:");
    console.log(JSON.stringify(testTypes, null, 2));
    mongoose.connection.close();
  })
  .catch((err) => {
    console.error("Error:", err);
    process.exit(1);
  });
