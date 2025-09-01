import React, { useState, useEffect, useCallback } from "react";
import { getTestStatus } from "../utils/testStatusUtils";
import ApiService from "../services/ApiService";
import "./TestResults.css";

const TestResults = ({ patientId, patientName, patientGender, onClose }) => {
  const [testResults, setTestResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTestResults = useCallback(async () => {
    try {
      const data = await ApiService.getTestResults(patientId);
      setTestResults(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    if (patientId) {
      fetchTestResults();
    }
  }, [patientId, fetchTestResults]);

  const getStatusColor = (result) => {
    const status = getTestStatus(
      result.testValue,
      result.testTypeId,
      patientGender
    );
    return status.color;
  };

  const getStatusText = (result) => {
    const status = getTestStatus(
      result.testValue,
      result.testTypeId,
      patientGender
    );
    return status.message;
  };

  // Get the appropriate normal range display based on gender-specific or general ranges
  const getNormalRangeDisplay = (testType) => {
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
        const result = {
          min: genderRange.normalMin,
          max: genderRange.normalMax,
          label: `Normal (${patientGender})`,
        };
        return result;
      }
    }

    // Fall back to general ranges
    if (testType.normalMin !== null && testType.normalMax !== null) {
      const result = {
        min: testType.normalMin,
        max: testType.normalMax,
        label: "Normal",
      };
      return result;
    }

    return null;
  };

  if (loading)
    return <div className="test-results-loading">Loading test results...</div>;
  if (error) return <div className="test-results-error">Error: {error}</div>;

  return (
    <div className="test-results-overlay">
      <div className="test-results-modal">
        <div className="test-results-header">
          <h3>Test Results for {patientName}</h3>
          {patientGender && (
            <span className="patient-gender-info">({patientGender})</span>
          )}
          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="test-results-content">
          {testResults.length === 0 ? (
            <div className="no-results">
              <p>No test results found for this patient.</p>
            </div>
          ) : (
            <div className="test-results-grid">
              {testResults.map((result) => {
                const normalRange = getNormalRangeDisplay(result.testTypeId);

                return (
                  <div key={result._id} className="test-result-card">
                    <div className="test-header">
                      <h4>{result.testTypeId?.testName || "Unknown Test"}</h4>
                      <span className="test-date">
                        {(() => {
                          const d = new Date(result.testDate);
                          if (isNaN(d.getTime())) return '';
                          const day = String(d.getDate()).padStart(2, '0');
                          const month = String(d.getMonth() + 1).padStart(2, '0');
                          const year = d.getFullYear();
                          return `${day}-${month}-${year}`;
                        })()}
                      </span>
                    </div>

                    <div className="test-value-section">
                      <div
                        className="test-value"
                        style={{ backgroundColor: getStatusColor(result) }}>
                        {typeof result.testValue === "object" &&
                        result.testValue.value !== undefined
                          ? result.testValue.value
                          : result.testValue}{" "}
                        {result.testTypeId?.unit || ""}
                      </div>
                      <div
                        className="test-status"
                        style={{ color: getStatusColor(result) }}>
                        {getStatusText(result)}
                      </div>
                      {typeof result.testValue === "object" &&
                        result.testValue.deviceId && (
                          <div className="device-info">
                            <strong>Device:</strong> {result.testValue.deviceId}
                          </div>
                        )}
                    </div>

                    {normalRange && (
                      <div className="normal-range">
                        {normalRange.label}: {normalRange.min} -{" "}
                        {normalRange.max}
                        {result.testTypeId?.unit &&
                          ` ${result.testTypeId.unit}`}
                      </div>
                    )}

                    {result.testTypeId?.useGenderSpecificRanges && (
                      <div className="range-type-indicator">
                        <span className="gender-specific-badge">
                          Gender-Specific Ranges
                        </span>
                      </div>
                    )}

                    {result.notes && (
                      <div className="test-notes">
                        <strong>Notes:</strong> {result.notes}
                      </div>
                    )}

                    {result.labTechnician && (
                      <div className="lab-tech">
                        <strong>Lab Tech:</strong> {result.labTechnician}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TestResults;
