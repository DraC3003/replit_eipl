// Test the getTestStatus function manually
// Copy and run this in browser console to test

const testType = {
  testName: "Hemoglobin",
  useGenderSpecificRanges: true,
  genderSpecificRanges: [
    {
      gender: "Male",
      normalMin: 13,
      normalMax: 17,
      criticalLow: 8,
      criticalHigh: 20,
    },
    {
      gender: "Female",
      normalMin: 12,
      normalMax: 15,
      criticalLow: 7,
      criticalHigh: 18,
    },
  ],
};

// Test cases
console.log("Testing Male patient:");
console.log("Value 14.5 (normal):", getTestStatus(14.5, testType, "Male"));
console.log("Value 12 (low):", getTestStatus(12, testType, "Male"));
console.log("Value 18 (high):", getTestStatus(18, testType, "Male"));
console.log("Value 6 (critical low):", getTestStatus(6, testType, "Male"));
console.log("Value 25 (critical high):", getTestStatus(25, testType, "Male"));

console.log("\nTesting Female patient:");
console.log("Value 13.5 (normal):", getTestStatus(13.5, testType, "Female"));
console.log("Value 11 (low):", getTestStatus(11, testType, "Female"));
console.log("Value 16 (high):", getTestStatus(16, testType, "Female"));

console.log("\nTesting compound testValue object:");
console.log(
  "Value {value: 14.5, deviceId: 'HEM001'}:",
  getTestStatus({ value: 14.5, deviceId: "HEM001" }, testType, "Male")
);
