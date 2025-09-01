// src/utils/testStatusUtils.js
export const getTestStatus = (testValue, testType, patientGender = null) => {
  if (!testType)
    return {
      status: "no_data",
      color: "#f0f0f0",
      message: "No test type data",
    }; // Handle both compound testValue object and legacy simple number
  let value;
  if (
    typeof testValue === "object" &&
    testValue !== null &&
    testValue.value !== undefined
  ) {
    // New compound structure: { value: 13.2, deviceId: "4A1" }
    value = parseFloat(testValue.value);
  } else if (typeof testValue === "number" || typeof testValue === "string") {
    // Legacy simple number or string
    value = parseFloat(testValue);
  } else {
    return {
      status: "no_data",
      color: "#f0f0f0",
      message: "No test value",
    };
  }

  // Check if test type uses gender-specific ranges
  if (
    testType.useGenderSpecificRanges &&
    testType.genderSpecificRanges &&
    patientGender
  ) {
    // Find the appropriate gender range
    const genderRange = testType.genderSpecificRanges.find(
      (range) => range.gender === patientGender
    );

    if (genderRange) {
      // Use gender-specific ranges
      const { normalMin, normalMax, criticalLow, criticalHigh } = genderRange;
      console.log("  Range values:", {
        normalMin,
        normalMax,
        criticalLow,
        criticalHigh,
      });

      // Critical values (highest priority)
      if (criticalHigh && value >= criticalHigh) {
        return {
          status: "critical_high",
          color: "#ff4444",
          message: "CRITICAL HIGH",
        };
      }
      if (criticalLow && value <= criticalLow) {
        return {
          status: "critical_low",
          color: "#ff4444",
          message: "CRITICAL LOW",
        };
      }

      // Normal range checks
      if (
        normalMin !== null &&
        normalMin !== undefined &&
        normalMax !== null &&
        normalMax !== undefined
      ) {
        if (value > normalMax) {
          return { status: "high", color: "#ffaa00", message: "HIGH" };
        }
        if (value < normalMin) {
          return { status: "low", color: "#ffaa00", message: "LOW" };
        }
        return { status: "normal", color: "#44aa44", message: "NORMAL" };
      }
    }
  }

  // Fall back to general ranges
  const normalMin = testType.normalMin;
  const normalMax = testType.normalMax;
  const criticalLow = testType.criticalLow;
  const criticalHigh = testType.criticalHigh;

  // Critical values
  if (criticalHigh && value >= criticalHigh) {
    return {
      status: "critical_high",
      color: "#ff4444",
      message: "CRITICAL HIGH",
    };
  }
  if (criticalLow && value <= criticalLow) {
    return {
      status: "critical_low",
      color: "#ff4444",
      message: "CRITICAL LOW",
    };
  }

  // Normal range checks
  if (
    normalMin !== null &&
    normalMin !== undefined &&
    normalMax !== null &&
    normalMax !== undefined
  ) {
    if (value > normalMax)
      return { status: "high", color: "#ffaa00", message: "HIGH" };
    if (value < normalMin)
      return { status: "low", color: "#ffaa00", message: "LOW" };
    return { status: "normal", color: "#44aa44", message: "NORMAL" };
  }

  return {
    status: "unconfigured",
    color: "#9999ff",
    message: "NEEDS CONFIG",
  };
};
