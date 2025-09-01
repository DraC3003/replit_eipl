import React, { useState, useEffect } from "react";
import { getTestStatus } from "../utils/testStatusUtils";
import ApiService from "../services/ApiService";
import "./AddTestResult.css";

const AddTestResult = ({
  onClose,
  onTestResultAdded,
  selectedPatient = null,
}) => {
  const [patients, setPatients] = useState([]);
  const [testTypes, setTestTypes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    patientId: selectedPatient?.patientId || "",
    testTypeId: "",
    testValue: "",
    deviceId: "",
    testDate: new Date().toISOString().split("T")[0],
    labTechnician: "",
    notes: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedPatient) {
      setFormData((prev) => ({
        ...prev,
        patientId: selectedPatient.patientId,
      }));
    }
  }, [selectedPatient]);

  const fetchData = async () => {
    try {
      const [patientsData, testTypesData] = await Promise.all([
        ApiService.getPatients(),
        ApiService.getTestTypes(),
      ]);

      setPatients(patientsData);
      setTestTypes(testTypesData);
    } catch (error) {
      setErrors({
        general: error.message || "Failed to load data. Please try again.",
      });
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.patientId) {
      newErrors.patientId = "Please select a patient";
    }

    if (!formData.testTypeId) {
      newErrors.testTypeId = "Please select a test type";
    }

    if (!formData.testValue.trim()) {
      newErrors.testValue = "Test value is required";
    } else {
      const value = parseFloat(formData.testValue);
      if (isNaN(value)) {
        newErrors.testValue = "Test value must be a valid number";
      } else if (value < 0) {
        newErrors.testValue = "Test value cannot be negative";
      } else if (value > 100000) {
        newErrors.testValue = "Test value seems unusually high. Please verify.";
      }
    }

    if (!formData.testDate) {
      newErrors.testDate = "Test date is required";
    } else {
      const testDate = new Date(formData.testDate);
      const today = new Date();
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(today.getFullYear() - 1);

      if (testDate > today) {
        newErrors.testDate = "Test date cannot be in the future";
      } else if (testDate < oneYearAgo) {
        newErrors.testDate = "Test date seems too old. Please verify.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const testData = {
        patientId: formData.patientId,
        testTypeId: formData.testTypeId,
        testValue: {
          value: parseFloat(formData.testValue),
          deviceId: formData.deviceId.trim() || null,
        },
        testDate: formData.testDate,
        labTechnician: formData.labTechnician.trim() || null,
        notes: formData.notes.trim() || null,
      };

      const newTestResult = await ApiService.addTestResult(testData);
      onTestResultAdded(newTestResult);
      onClose();
    } catch (error) {
      setErrors({
        general:
          error.message || "Failed to add test result. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  // Get selected test type and patient for gender-specific status calculation
  const selectedTestType = testTypes.find(
    (tt) => tt._id === formData.testTypeId
  );

  const selectedPatientData = patients.find(
    (p) => p.patientId === formData.patientId
  );
  const patientGender = selectedPatientData?.gender;

  // Enhanced status calculation using gender-specific ranges
  const testStatus =
    formData.testValue && selectedTestType
      ? getTestStatus(
          parseFloat(formData.testValue),
          selectedTestType,
          patientGender
        )
      : null;

  // Get the appropriate normal range display based on gender-specific or general ranges
  const getNormalRangeDisplay = (testType, patientGender) => {
    if (
      testType.useGenderSpecificRanges &&
      testType.genderSpecificRanges &&
      patientGender
    ) {
      const genderRange = testType.genderSpecificRanges.find(
        (range) => range.gender === patientGender
      );

      if (
        genderRange &&
        genderRange.normalMin !== null &&
        genderRange.normalMax !== null
      ) {
        return {
          min: genderRange.normalMin,
          max: genderRange.normalMax,
          label: `Normal Range (${patientGender})`,
        };
      }
    }

    if (testType.normalMin !== null && testType.normalMax !== null) {
      return {
        min: testType.normalMin,
        max: testType.normalMax,
        label: "Normal Range",
      };
    }

    return null;
  };

  const normalRangeDisplay = selectedTestType
    ? getNormalRangeDisplay(selectedTestType, patientGender)
    : null;

  return (
    <div className="add-test-result-overlay">
      <div className="add-test-result-modal">
        <div className="add-test-result-header">
          <h3>Add Test Result</h3>
          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="add-test-result-form">
          {errors.general && (
            <div className="error-message general-error">{errors.general}</div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="patientId">Patient *</label>
              <select
                id="patientId"
                name="patientId"
                value={formData.patientId}
                onChange={handleChange}
                className={errors.patientId ? "error" : ""}
                disabled={selectedPatient}>
                <option value="">Select a patient</option>
                {patients.map((patient) => (
                  <option key={patient._id} value={patient.patientId}>
                    {patient.firstName} {patient.lastName} (ID:{" "}
                    {patient.patientId})
                    {patient.gender && ` - ${patient.gender}`}
                  </option>
                ))}
              </select>
              {errors.patientId && (
                <span className="error-message">{errors.patientId}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="testTypeId">Test Type *</label>
              <select
                id="testTypeId"
                name="testTypeId"
                value={formData.testTypeId}
                onChange={handleChange}
                className={errors.testTypeId ? "error" : ""}>
                <option value="">Select a test type</option>
                {testTypes.map((testType) => (
                  <option key={testType._id} value={testType._id}>
                    {testType.testName} {testType.unit && `(${testType.unit})`}
                    {testType.useGenderSpecificRanges && ""}
                  </option>
                ))}
              </select>
              {errors.testTypeId && (
                <span className="error-message">{errors.testTypeId}</span>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="testValue">Test Value *</label>
              <input
                type="number"
                step="0.01"
                id="testValue"
                name="testValue"
                value={formData.testValue}
                onChange={handleChange}
                placeholder="Enter test result value"
                className={errors.testValue ? "error" : ""}
              />
              {errors.testValue && (
                <span className="error-message">{errors.testValue}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="deviceId">Device ID</label>
              <input
                type="text"
                id="deviceId"
                name="deviceId"
                value={formData.deviceId}
                onChange={handleChange}
                placeholder="Enter device ID (optional)"
                className={errors.deviceId ? "error" : ""}
              />
              {errors.deviceId && (
                <span className="error-message">{errors.deviceId}</span>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="testDate">Test Date *</label>
              <input
                type="date"
                id="testDate"
                name="testDate"
                value={formData.testDate}
                onChange={handleChange}
                className={errors.testDate ? "error" : ""}
              />
              {errors.testDate && (
                <span className="error-message">{errors.testDate}</span>
              )}
            </div>
          </div>

          {/* Enhanced Status Preview with Gender-Specific Support */}
          {testStatus && (
            <div className="status-preview">
              <div
                className="status-indicator"
                style={{ backgroundColor: testStatus.color }}>
                <strong>Status Preview:</strong> {testStatus.message}
              </div>

              {normalRangeDisplay && (
                <div className="normal-range-info">
                  {normalRangeDisplay.label}: {normalRangeDisplay.min} -{" "}
                  {normalRangeDisplay.max} {selectedTestType.unit || ""}
                </div>
              )}

              {selectedTestType?.useGenderSpecificRanges && patientGender && (
                <div className="gender-specific-indicator">
                  <span className="gender-badge">
                    Using {patientGender}-specific ranges
                  </span>
                </div>
              )}

              {selectedTestType?.useGenderSpecificRanges && !patientGender && (
                <div className="gender-warning">
                  <span className="warning-badge">
                    This test uses gender-specific ranges, but patient gender is
                    not specified
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="form-group full-width">
            <label htmlFor="labTechnician">Lab Technician</label>
            <input
              type="text"
              id="labTechnician"
              name="labTechnician"
              value={formData.labTechnician}
              onChange={handleChange}
              placeholder="Name of lab technician (optional)"
            />
          </div>

          <div className="form-group full-width">
            <label htmlFor="notes">Notes</label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              placeholder="Additional notes or observations (optional)"
              rows="3"
            />
          </div>

          <div className="form-actions">
            <button type="button" onClick={onClose} className="btn-cancel">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-submit">
              {loading ? "Adding Test Result..." : "Add Test Result"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddTestResult;
