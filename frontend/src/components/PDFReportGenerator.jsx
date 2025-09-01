import React, { useState, useEffect } from "react";
import jsPDF from "jspdf";
import "jspdf-autotable";
import ApiService from "../services/ApiService";
import "./PDFReportGenerator.css";

const PDFReportGenerator = () => {
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredPatients, setFilteredPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [testResults, setTestResults] = useState([]);
  const [patientDetails, setPatientDetails] = useState(null);

  const fetchPatients = async () => {
    try {
      const data = await ApiService.getPatients();
      setPatients(data);
      setFilteredPatients(data);
      setError("");
    } catch (err) {
      setError("Failed to fetch patients: " + err.message);
      console.error("Error fetching patients:", err);
    }
  };

  const fetchTestResults = async (patientId) => {
    try {
      const results = await ApiService.getTestResults(patientId);
      setTestResults(results);
      setError("");
    } catch (err) {
      setError("Failed to fetch test results: " + err.message);
      console.error("Error fetching test results:", err);
    }
  };

  const filterPatients = () => {
    if (!searchTerm.trim()) {
      setFilteredPatients(patients);
      return;
    }

    const term = searchTerm.toLowerCase();
    const filtered = patients.filter((patient) => {
      const fullName = `${patient.firstName || ""} ${
        patient.lastName || ""
      }`.toLowerCase();
      const patientId = (patient.patientId || "").toLowerCase();
      const phone = (patient.phone || "").toLowerCase();

      return (
        fullName.includes(term) ||
        patientId.includes(term) ||
        phone.includes(term)
      );
    });

    setFilteredPatients(filtered);
  };

  const getSelectedPatientData = () => {
    return patients.find((p) => p.patientId === selectedPatient);
  };

  useEffect(() => {
    const loadPatients = async () => {
      setLoading(true);
      await fetchPatients();
      setLoading(false);
    };
    loadPatients();
  }, []);

  useEffect(() => {
    filterPatients();
  }, [searchTerm, patients]);

  useEffect(() => {
    if (selectedPatient) {
      const patient = getSelectedPatientData();
      setPatientDetails(patient);
      fetchTestResults(selectedPatient);
    } else {
      setPatientDetails(null);
      setTestResults([]);
    }
  }, [selectedPatient]);

  const generatePDFReport = async () => {
    if (!selectedPatient) {
      alert("Please select a patient first");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const patient = getSelectedPatientData();

      // Initialize jsPDF with A4 format explicitly
      const doc = new jsPDF("portrait", "mm", "a4");

      doc.setProperties({
        title: `Medical Report - ${patient.firstName} ${patient.lastName}`,
        creator: "HITECH Medical College & Hospital",
      });

      // Start content higher up on the page
      let yPos = 15;

      // Hospital header - centered
      doc.setFontSize(14);
      doc.setFont(undefined, "bold");
      doc.text("HITECH MEDICAL COLLEGE & HOSPITAL", 105, yPos, {
        align: "center",
      });

      yPos += 6;
      doc.setFontSize(10);
      doc.setFont(undefined, "normal");
      doc.text(
        "Hi-Tech Hospital Road, Pandra, Rasulgarh, Bhubaneswar, Odisha 751025",
        105,
        yPos,
        { align: "center" }
      );

      yPos += 5;
      doc.text("Phone: 0674 350 0900", 105, yPos, { align: "center" });

      yPos += 15;

      // DEPARTMENT - Above patient info box
      doc.setFontSize(12);
      doc.setFont(undefined, "bold");
      doc.text("DEPARTMENT OF BIOCHEMISTRY", 105, yPos, { align: "center" });

      yPos += 15;

      // PATIENT INFORMATION BOX
      const boxX = 20;
      const boxY = yPos;
      const boxWidth = 170;
      const boxHeight = 35;

      // Draw the patient information box border
      doc.setLineWidth(0.5);
      doc.rect(boxX, boxY, boxWidth, boxHeight);

      // PATIENT INFORMATION header - centered in box
      doc.setFontSize(12);
      doc.setFont(undefined, "bold");
      doc.text("PATIENT INFORMATION", 105, boxY + 8, { align: "center" });

      // Patient details inside the box
      yPos = boxY + 18;
      doc.setFontSize(10);
      doc.setFont(undefined, "normal");

      // Format patient name with phone number next to it
      const patientName = `${patient.firstName || ""} ${
        patient.lastName || ""
      }`.trim();
      const patientPhone = patient.phone ? ` (${patient.phone})` : "";
      const nameWithPhone = patientName + patientPhone;

      const ageDisplay = patient.age || "___";
      const genderDisplay = patient.gender || "Male";

      // Row 1: Patient Name with phone and Patient ID
      doc.setFont(undefined, "bold");
      doc.text("Patient Name:", 25, yPos);
      doc.setFont(undefined, "normal");
      doc.text(nameWithPhone, 70, yPos);

      doc.setFont(undefined, "bold");
      doc.text("Age/Sex:", 140, yPos);
      doc.setFont(undefined, "normal");
      doc.text(`${ageDisplay}/${genderDisplay}`, 170, yPos);

      yPos += 8;

      // Row 2: Received & Reported Date and Ref by - UPDATED WITH TWEAK #2
      doc.setFont(undefined, "bold");
      doc.text("Received & Reported Date:", 25, yPos);
      doc.setFont(undefined, "normal");

      // Use the earliest test date if test results exist
      let displayDate;
      if (testResults.length > 0) {
        const earliestTestDate = testResults.reduce((earliest, result) => {
          const resultDate = new Date(result.testDate);
          const earliestDate = new Date(earliest);
          return resultDate < earliestDate ? result.testDate : earliest;
        }, testResults[0].testDate);
        displayDate = new Date(earliestTestDate).toLocaleDateString("en-GB");
      } else {
        displayDate = new Date().toLocaleDateString("en-GB");
      }

      doc.text(displayDate, 85, yPos);

      doc.setFont(undefined, "bold");
      doc.text("Ref by:", 140, yPos);
      doc.setFont(undefined, "normal");
      doc.text("HITECH", 155, yPos);

      yPos += 8;

      // Row 3: Age/Sex and Specimen
      doc.setFont(undefined, "bold");
      doc.text("Patient ID:", 25, yPos);
      doc.setFont(undefined, "normal");
      doc.text(patient.patientId || "29", 50, yPos);

      doc.setFont(undefined, "bold");
      doc.text("Specimen:", 140, yPos);
      doc.setFont(undefined, "normal");
      doc.text("Blood", 165, yPos);

      // Move past the patient info box with proper spacing
      yPos = boxY + boxHeight + 25;

      // Laboratory test results title
      doc.setFontSize(12);
      doc.setFont(undefined, "bold");
      doc.text("LABORATORY TEST RESULTS", 105, yPos, { align: "center" });

      yPos += 15;

      // Table headers
      doc.setFontSize(10);
      doc.setFont(undefined, "bold");

      const colPositions = {
        parameter: 30,
        result: 80,
        reference: 130,
        method: 175,
      };

      doc.text("Parameter", colPositions.parameter, yPos);
      doc.text("Result Value", colPositions.result, yPos);
      doc.text("Biological Reference", colPositions.reference, yPos);
      doc.text("Method", colPositions.method, yPos);

      yPos += 8;

      // Test results data - UPDATED WITH TWEAK #1
      doc.setFont(undefined, "normal");
      doc.setFontSize(9);

      if (testResults.length === 0) {
        doc.text("No test results available for this patient.", 30, yPos);
      } else {
        testResults.forEach((result) => {
          const testType = result.testTypeId;
          const testValue = result.testValue;
          const patient = patientDetails;

          const parameterText = testType.displayName || testType.testName;

          // Format testValue for display
          let displayValue;
          if (typeof testValue === "object" && testValue !== null) {
            // If value exists and deviceId is missing/null/empty, show only value
            if (
              (testValue.deviceId === undefined ||
                testValue.deviceId === null ||
                testValue.deviceId === "") &&
              testValue.value !== undefined
            ) {
              displayValue = `${testValue.value}`;
            } else if (testValue.deviceId && testValue.value !== undefined) {
              displayValue = `${testValue.deviceId}->${testValue.value}`;
            } else if (testValue.value !== undefined) {
              displayValue = `${testValue.value}`;
            } else {
              // Handle other object structures
              const entries = Object.entries(testValue);
              if (entries.length > 0) {
                displayValue = entries
                  .map(([key, value]) => `${key}->${value}`)
                  .join(", ");
              } else {
                displayValue = "N/A";
              }
            }
          } else {
            displayValue = testValue;
          }

          const resultText = `${displayValue} ${testType.unit || ""}`;

          // Calculate proper biological reference range using gender-specific logic
          let referenceText = "Not defined";
          let minRange = testType.normalMin;
          let maxRange = testType.normalMax;
          let rangesConfigured = false;

          // Check if we have gender-specific ranges
          if (
            testType.useGenderSpecificRanges &&
            testType.genderSpecificRanges &&
            patient &&
            patient.gender
          ) {
            // Find gender-specific range (handle both "Male"/"Female" and "male"/"female")
            const genderRange = testType.genderSpecificRanges.find(
              (range) =>
                range.gender &&
                range.gender.toLowerCase() === patient.gender.toLowerCase()
            );

            if (genderRange) {
              minRange = genderRange.normalMin;
              maxRange = genderRange.normalMax;
              rangesConfigured = minRange !== null && maxRange !== null;
            }
          } else {
            // Use base ranges if no gender-specific ranges
            rangesConfigured =
              testType.normalMin !== null && testType.normalMax !== null;
          }

          // Format reference range using the actual ranges used for calculation
          if (rangesConfigured && minRange !== null && maxRange !== null) {
            referenceText = `${minRange} - ${maxRange} ${testType.unit || ""}`;
          }

          // TWEAK #1: Use test type description in method field
          const methodText =
            testType.description || testType.method || "Standard Method";

          doc.text(parameterText, colPositions.parameter, yPos);
          doc.text(resultText, colPositions.result, yPos);
          doc.text(referenceText, colPositions.reference, yPos);
          doc.text(methodText, colPositions.method, yPos);

          yPos += 8;

          // Page break with proper A4 margins
          if (yPos > 270) {
            doc.addPage();
            yPos = 20;
          }
        });
      }

      // Footer section - positioned better for A4
      yPos += 25;

      doc.setFontSize(9);
      doc.setFont(undefined, "normal");

      doc.text(
        "Suggested Clinical correlation *if yes please discuss",
        30,
        yPos
      );
      yPos += 8;
      doc.text("Test items relate only to the item tested", 30, yPos);
      yPos += 8;
      doc.text(
        "No part of the report can reproduced without permission of the admin",
        30,
        yPos
      );
      yPos += 15;

      doc.setFontSize(10);
      doc.setFont(undefined, "bold");
      doc.text("**THIS IS A SYSTEM GENERATED REPORT**", 105, yPos, {
        align: "center",
      });

      const filename = `Medical_Report_${patient.patientId}_${
        new Date().toISOString().split("T")[0]
      }.pdf`;
      doc.save(filename);

      alert(`PDF medical report generated successfully: ${filename}`);
    } catch (err) {
      setError(`Failed to generate PDF: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pdf-report-generator">
      <h2>PDF Report Generation</h2>
      <p>Generate PDF</p>

      {loading && patients.length === 0 && (
        <div className="loading-message">Loading patients...</div>
      )}

      <div className="selection-section">
        <h3>Select Patient</h3>

        <div className="search-box">
          <input
            type="text"
            placeholder="Search by name, patient ID, or phone"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="patient-dropdown">
          <select
            value={selectedPatient}
            onChange={(e) => setSelectedPatient(e.target.value)}
            className="patient-select">
            <option value="">Select a patient</option>
            {filteredPatients.map((patient) => (
              <option key={patient._id} value={patient.patientId}>
                {`${patient.firstName || ""} ${patient.lastName || ""}`.trim()}{" "}
                (ID: {patient.patientId})
                {patient.phone ? ` - ${patient.phone}` : ""}
              </option>
            ))}
          </select>
        </div>

        {patientDetails && (
          <div className="selected-patient-info">
            <h4>Selected Patient Details</h4>
            <div className="patient-details">
              <p>
                <strong>Name:</strong>{" "}
                {`${patientDetails.firstName || ""} ${
                  patientDetails.lastName || ""
                }`.trim()}
              </p>
              <p>
                <strong>ID:</strong> {patientDetails.patientId}
              </p>
              <p>
                <strong>Age:</strong>{" "}
                {patientDetails.age
                  ? `${patientDetails.age} years`
                  : "Not specified"}
              </p>
              <p>
                <strong>Gender:</strong>{" "}
                {patientDetails.gender || "Not specified"}
              </p>
              <p>
                <strong>Phone:</strong> {patientDetails.phone || "Not provided"}
              </p>
              <p>
                <strong>Test Results:</strong> {testResults.length} records
                found
              </p>
            </div>
          </div>
        )}
      </div>

      {error && <div className="error-message">Error: {error}</div>}

      <div className="generate-section">
        <button
          onClick={generatePDFReport}
          disabled={!selectedPatient || loading}
          className="generate-btn">
          {loading ? "Generating PDF" : "Generate PDF Report"}
        </button>
        <button
          onClick={generateBlankPDFTemplate}
          disabled={loading}
          className="generate-btn"
          style={{ marginLeft: 12 }}>
          Generate Blank Template
        </button>
      </div>
    </div>
  );
};
// Generate a blank PDF template (no patient or test data)
const generateBlankPDFTemplate = () => {
  const doc = new jsPDF("portrait", "mm", "a4");
  let yPos = 15;
  doc.setProperties({
    title: `Medical Report Template`,
    creator: "HITECH Medical College & Hospital",
  });
  doc.setFontSize(14);
  doc.setFont(undefined, "bold");
  doc.text("HITECH MEDICAL COLLEGE & HOSPITAL", 105, yPos, { align: "center" });
  yPos += 6;
  doc.setFontSize(10);
  doc.setFont(undefined, "normal");
  doc.text(
    "Hi-Tech Hospital Road, Pandra, Rasulgarh, Bhubaneswar, Odisha 751025",
    105,
    yPos,
    { align: "center" }
  );
  yPos += 5;
  doc.text("Phone: 0674 350 0900", 105, yPos, { align: "center" });
  yPos += 15;
  doc.setFontSize(12);
  doc.setFont(undefined, "bold");
  doc.text("DEPARTMENT OF BIOCHEMISTRY", 105, yPos, { align: "center" });
  yPos += 15;
  // Patient info box
  const boxX = 20;
  const boxY = yPos;
  const boxWidth = 170;
  const boxHeight = 35;
  doc.setLineWidth(0.5);
  doc.rect(boxX, boxY, boxWidth, boxHeight);
  doc.setFontSize(12);
  doc.setFont(undefined, "bold");
  doc.text("PATIENT INFORMATION", 105, boxY + 8, { align: "center" });
  yPos = boxY + 18;
  doc.setFontSize(10);
  doc.setFont(undefined, "normal");
  doc.text("Patient Name:", 25, yPos);
  doc.text("Age/Sex:", 140, yPos);
  yPos += 8;
  doc.text("Received & Reported Date:", 25, yPos);
  doc.text("Ref by:", 140, yPos);
  yPos += 8;
  doc.text("Patient ID:", 25, yPos);
  doc.text("Specimen:", 140, yPos);
  yPos = boxY + boxHeight + 25;
  doc.setFontSize(12);
  doc.setFont(undefined, "bold");
  doc.text("LABORATORY TEST RESULTS", 105, yPos, { align: "center" });
  yPos += 15;
  doc.setFontSize(10);
  doc.setFont(undefined, "bold");
  const colPositions = {
    parameter: 30,
    result: 80,
    reference: 130,
    method: 175,
  };
  doc.text("Parameter", colPositions.parameter, yPos);
  doc.text("Result Value", colPositions.result, yPos);
  doc.text("Biological Reference", colPositions.reference, yPos);
  doc.text("Method", colPositions.method, yPos);
  yPos += 8;
  doc.setFont(undefined, "normal");
  doc.setFontSize(9);
  // Footer
  yPos += 25;
  doc.setFontSize(9);
  doc.setFont(undefined, "normal");
  doc.text("Suggested Clinical correlation *if yes please discuss", 30, yPos);
  yPos += 8;
  doc.text("Test items relate only to the item tested", 30, yPos);
  yPos += 8;
  doc.text(
    "No part of the report can reproduced without permission of the admin",
    30,
    yPos
  );
  yPos += 15;
  doc.setFontSize(10);
  doc.setFont(undefined, "bold");
  doc.text("**THIS IS A SYSTEM GENERATED REPORT**", 105, yPos, {
    align: "center",
  });
  const filename = `Medical_Report_Template.pdf`;
  doc.save(filename);
  alert(`Blank PDF template generated: ${filename}`);
};

export default PDFReportGenerator;
