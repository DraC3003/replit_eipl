import React, { useState, useEffect } from "react";
import Papa from "papaparse";
import ApiService from "../services/ApiService";
import "./CSVImport.css";

const CSVImport = ({ onImportComplete }) => {
  const [step, setStep] = useState(1);
  const [selectedFile, setSelectedFile] = useState(null);
  const [csvData, setCsvData] = useState(null);
  const [columnMapping, setColumnMapping] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [importResult, setImportResult] = useState(null);

  // Google Drive import state
  const [googleDriveUrl, setGoogleDriveUrl] = useState("");
  const [googleDriveRawUrl, setGoogleDriveRawUrl] = useState("");
  const [googleDriveCsv, setGoogleDriveCsv] = useState(null);
  // Device Google Import state
  const [deviceGoogleUrl, setDeviceGoogleUrl] = useState("");
  const [deviceGoogleCsv, setDeviceGoogleCsv] = useState(null);
  const [deviceGoogleError, setDeviceGoogleError] = useState("");
  // Device Google Import logic
  const handleDeviceGoogleUrlChange = (e) => {
    setDeviceGoogleUrl(e.target.value);
    setDeviceGoogleError("");
  };

  const fetchDeviceGoogleCsv = async () => {
    setLoading(true);
    setDeviceGoogleError("");
    setDeviceGoogleCsv(null);
    setImportResult(null);
    setStep(1);
    try {
      // Use backend proxy endpoint to fetch CSV (bypasses CORS)
      const csvText = await ApiService.fetchGoogleDriveCsv(deviceGoogleUrl);
      Papa.parse(csvText, {
        header: false,
        skipEmptyLines: true,
        complete: (results) => {
          if (!results.data || results.data.length === 0) {
            setDeviceGoogleError("CSV file is empty or invalid");
            setLoading(false);
            return;
          }
          // Parse rows: first column is date, second column is 'id,test, value,raw'
          const parsedRows = results.data.map((row) => {
            const date = row[0] ? row[0].split(" ")[0] : "";
            const parts = row[1] ? row[1].split(",") : [];
            return {
              patientId: parts[0] ? parts[0].trim() : "",
              testName: parts[1] ? parts[1].trim() : "",
              testValue: parts[2] ? parts[2].trim() : "",
              testDate: date,
            };
          });
          // Filter out incomplete rows
          const validRows = parsedRows.filter(
            (r) => r.patientId && r.testName && r.testValue && r.testDate
          );
          if (validRows.length === 0) {
            setDeviceGoogleError("No valid rows found in file");
            setLoading(false);
            return;
          }
          setDeviceGoogleCsv({
            columns: ["patientId", "testName", "testValue", "testDate"],
            preview: validRows.slice(0, 5),
            totalRows: validRows.length,
            allRows: validRows,
          });
          setStep(2);
        },
        error: (err) => {
          setDeviceGoogleError("CSV parsing error: " + err.message);
          setLoading(false);
        },
      });
    } catch (err) {
      setDeviceGoogleError(err.message || "Failed to fetch or parse CSV");
      setLoading(false);
    }
    setLoading(false);
  };
  // Recent links state
  const [recentLinks, setRecentLinks] = useState([]);
  const RECENT_LINKS_KEY = "csvImportRecentLinks";
  const RECENT_LINKS_MAX = 5;

  // Load recent links from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(RECENT_LINKS_KEY);
    if (stored) {
      try {
        setRecentLinks(JSON.parse(stored));
      } catch {
        setRecentLinks([]);
      }
    }
  }, []);

  // Save a new link to history (queue: oldest at top, newest at bottom)
  const saveRecentLink = (url) => {
    if (!url) return;
    setRecentLinks((prev) => {
      const filtered = prev.filter((l) => l !== url);
      let updated = [...filtered, url]; // add new link to end
      if (updated.length > RECENT_LINKS_MAX) {
        updated = updated.slice(updated.length - RECENT_LINKS_MAX); // keep only last N
      }
      localStorage.setItem(RECENT_LINKS_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file && file.type === "text/csv") {
      setSelectedFile(file);
      setError("");
      setStep(1);
      setCsvData(null);
      setImportResult(null);
    } else {
      setError("Please select a valid CSV file");
    }
  };

  // Google Drive CSV fetch and parse
  const handleGoogleDriveUrlChange = (e) => {
    setGoogleDriveUrl(e.target.value);
    setError("");
  };

  // When fetching, save to history
  const handleFetchGoogleDriveCsv = async () => {
    await fetchGoogleDriveCsv();
    saveRecentLink(googleDriveUrl);
  };

  // Convert Google Drive share link to direct download link
  const getGoogleDriveRawUrl = (url) => {
    // Accepts Google Sheets links like https://docs.google.com/spreadsheets/d/SHEET_ID/edit?usp=sharing
    const sheetsMatch = url.match(
      /https?:\/\/docs\.google\.com\/spreadsheets\/d\/([\w-]+)/
    );
    if (sheetsMatch && sheetsMatch[1]) {
      return `https://docs.google.com/spreadsheets/d/${sheetsMatch[1]}/export?format=csv`;
    }
    // Accepts Google Drive file links like https://drive.google.com/file/d/FILE_ID/view?usp=sharing
    const match = url.match(/\/d\/([\w-]+)/);
    if (match && match[1]) {
      return `https://drive.google.com/uc?export=download&id=${match[1]}`;
    }
    // Accepts already direct links
    if (url.includes("uc?export=download") || url.includes("export?format=csv"))
      return url;
    return null;
  };

  const fetchGoogleDriveCsv = async () => {
    setLoading(true);
    setError("");
    setCsvData(null);
    setImportResult(null);
    setGoogleDriveCsv(null);
    setStep(1);
    try {
      // Use backend proxy endpoint to fetch CSV (bypasses CORS)
      const csvText = await ApiService.fetchGoogleDriveCsv(googleDriveUrl);
      Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          if (!results.data || results.data.length === 0) {
            setError("CSV file is empty or invalid");
            setLoading(false);
            return;
          }
          const columns = results.meta.fields || Object.keys(results.data[0]);
          const preview = results.data.slice(0, 5);
          // Try to map columns to standard fields
          const detectedMapping = {};
          const lowerCols = columns.map((c) => c.toLowerCase().trim());
          const fieldMap = {
            patientId: ["patient id", "patientid", "id"],
            name: ["patient name"], // Only match 'patient name' for patient name
            age: ["age"],
            gender: ["gender"],
            phone: ["phone"],
            testName: ["test name"],
            testValue: ["test value"],
            deviceId: ["device id"],
            testDate: ["test date"],
          };
          Object.entries(fieldMap).forEach(([key, patterns]) => {
            for (let i = 0; i < columns.length; i++) {
              if (
                patterns.some(
                  (p) => lowerCols[i] === p || lowerCols[i].includes(p)
                )
              ) {
                detectedMapping[key] = columns[i];
                break;
              }
            }
          });
          setGoogleDriveCsv({
            columns,
            preview,
            totalRows: results.data.length,
            detectedMapping,
            allRows: results.data,
          });
          setColumnMapping(detectedMapping);
          setStep(2);
        },
        error: (err) => {
          setError("CSV parsing error: " + err.message);
          setLoading(false);
        },
      });
    } catch (err) {
      setError(err.message || "Failed to fetch or parse CSV");
      setLoading(false);
    }
    setLoading(false);
  };

  const analyzeFile = async () => {
    if (!selectedFile) {
      setError("Please select a CSV file first");
      return;
    }

    setLoading(true);
    setError("");

    const formData = new FormData();
    formData.append("csvFile", selectedFile);

    try {
      const result = await ApiService.previewCSV(formData);

      if (result.success) {
        setCsvData(result);
        setColumnMapping(result.detectedMapping || {});
        setStep(2);
      } else {
        setError(result.error || "Failed to analyze CSV file");
      }
    } catch (err) {
      setError(err.message || "Network error while analyzing file");
    } finally {
      setLoading(false);
    }
  };

  const updateMapping = (field, column) => {
    setColumnMapping((prev) => ({
      ...prev,
      [field]: column,
    }));
  };

  const importData = async () => {
    setLoading(true);
    setError("");

    // If importing from Google Drive CSV
    if (googleDriveCsv) {
      try {
        // Convert CSV data to Blob and send as file
        const csvString = Papa.unparse(googleDriveCsv.allRows);
        const blob = new Blob([csvString], { type: "text/csv" });
        const formData = new FormData();
        formData.append("csvFile", blob, "google-drive.csv");
        formData.append("columnMapping", JSON.stringify(columnMapping));
        formData.append("checkDuplicates", "true");
        const result = await ApiService.importCSV(formData);
        if (result.success) {
          setImportResult(result);
          setStep(3);
          if (onImportComplete) onImportComplete(result);
        } else {
          setError(result.error || "Failed to import CSV data");
        }
      } catch (err) {
        setError(err.message || "Network error while importing data");
      } finally {
        setLoading(false);
      }
      return;
    }
    // If importing from Device Google CSV
    if (deviceGoogleCsv) {
      try {
        // Convert deviceGoogleCsv.allRows to CSV string
        const csvString = Papa.unparse(deviceGoogleCsv.allRows);
        const blob = new Blob([csvString], { type: "text/csv" });
        const formData = new FormData();
        formData.append("csvFile", blob, "device-google.csv");
        // Provide a column mapping for the backend
        formData.append(
          "columnMapping",
          JSON.stringify({
            patientId: "patientId",
            testName: "testName",
            testValue: "testValue",
            testDate: "testDate",
          })
        );
        formData.append("checkDuplicates", "true");
        const result = await ApiService.importCSV(formData);
        if (result.success) {
          setImportResult(result);
          setStep(3);
          if (onImportComplete) onImportComplete(result);
        } else {
          setError(result.error || "Failed to import CSV data");
        }
      } catch (err) {
        setError(err.message || "Network error while importing data");
      } finally {
        setLoading(false);
      }
      return;
    }
    // Normal file import
    const formData = new FormData();
    formData.append("csvFile", selectedFile);
    formData.append("columnMapping", JSON.stringify(columnMapping));
    formData.append("checkDuplicates", "true");
    try {
      const result = await ApiService.importCSV(formData);
      if (result.success) {
        setImportResult(result);
        setStep(3);
        if (onImportComplete) onImportComplete(result);
      } else {
        setError(result.error || "Failed to import CSV data");
      }
    } catch (err) {
      setError(err.message || "Network error while importing data");
    } finally {
      setLoading(false);
    }
  };

  const resetImport = () => {
    setStep(1);
    setSelectedFile(null);
    setCsvData(null);
    setColumnMapping({});
    setError("");
    setImportResult(null);
    setGoogleDriveUrl("");
    setGoogleDriveRawUrl("");
    setGoogleDriveCsv(null);
  };

  const standardFields = [
    { key: "patientId", label: "Patient ID", required: true },
    { key: "name", label: "Patient Name", required: false },
    { key: "firstName", label: "First Name", required: false },
    { key: "lastName", label: "Last Name", required: false },
    { key: "age", label: "Age", required: false },
    { key: "gender", label: "Gender", required: false },
    { key: "phone", label: "Phone", required: false },
    { key: "email", label: "Email", required: false },
    { key: "testName", label: "Test Name", required: true },
    { key: "testValue", label: "Test Value", required: true },
    { key: "deviceId", label: "Device ID", required: false },
    { key: "unit", label: "Unit", required: false },
    { key: "testDate", label: "Test Date", required: false },
    { key: "labTechnician", label: "Lab Technician", required: false },
    { key: "notes", label: "Notes", required: false },
  ];

  return (
    <div className="csv-import">
      <h2>CSV Data Import</h2>
      <p className="import-description">Import patient data</p>

      {error && <div className="error-message">{error}</div>}

      {/* Google Drive/Sheets Import Option */}
      <div className="import-step">
        <div className="step-header">
          <span className={`step-number ${step >= 1 ? "active" : ""}`}>1b</span>
          <h3>Or Import from Google Drive/Sheets Link</h3>
        </div>
        <div className="file-input-container">
          <div
            style={{ display: "flex", flexDirection: "column", width: "80%" }}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <input
                type="text"
                placeholder="Paste Google Drive CSV or Google Sheets link here"
                value={googleDriveUrl}
                onChange={handleGoogleDriveUrlChange}
                className="gdrive-input"
                style={{ width: "100%" }}
                list="recent-links-list"
              />
              <button
                onClick={handleFetchGoogleDriveCsv}
                disabled={loading || !googleDriveUrl}
                className="btn-primary"
                style={{ marginLeft: 8 }}>
                {loading ? "Fetching..." : "Fetch CSV"}
              </button>
            </div>
            {/* Recent links as clickable serial numbers */}
            {recentLinks.length > 0 && (
              <div style={{ marginTop: 4 }}>
                <label style={{ fontSize: "0.9em", color: "#666" }}>
                  Recent links:
                </label>
                <div style={{ display: "flex", gap: 8, marginTop: 2 }}>
                  {recentLinks.map((link, idx) => (
                    <a
                      key={idx}
                      href="#"
                      style={{
                        textDecoration: "underline",
                        color: "#1976d2",
                        fontWeight: "bold",
                        fontSize: "1.1em",
                        cursor: "pointer",
                        padding: "2px 8px",
                        borderRadius: "4px",
                        background:
                          googleDriveUrl === link ? "#e3f2fd" : "transparent",
                      }}
                      title={link}
                      onClick={(e) => {
                        e.preventDefault();
                        setGoogleDriveUrl(link);
                        setError("");
                      }}>
                      {idx + 1}
                    </a>
                  ))}
                </div>
                <div style={{ fontSize: "0.8em", color: "#888", marginTop: 2 }}>
                  Click a number to select a previous link
                </div>
              </div>
            )}
          </div>
        </div>
        <p style={{ fontSize: "0.9em", color: "#666" }}>
          Format: Google Drive link to a CSV file or Google Sheets link.
          <br />
          Example (Drive):
          https://drive.google.com/file/d/FILE_ID/view?usp=sharing
          <br />
          Example (Sheets):
          https://docs.google.com/spreadsheets/d/SHEET_ID/edit?usp=sharing
        </p>
      </div>

      {/* Device Google Import Option */}
      <div className="import-step">
        <div className="step-header">
          <span className={`step-number ${step >= 1 ? "active" : ""}`}>1c</span>
          <h3>Or Device Google Import</h3>
        </div>
        <div className="file-input-container">
          <div
            style={{ display: "flex", flexDirection: "column", width: "80%" }}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <input
                type="text"
                placeholder="Paste Google Drive CSV/Sheet/XLSX link here (Device format)"
                value={deviceGoogleUrl}
                onChange={handleDeviceGoogleUrlChange}
                className="gdrive-input"
                style={{ width: "100%" }}
              />
              <button
                onClick={fetchDeviceGoogleCsv}
                disabled={loading || !deviceGoogleUrl}
                className="btn-primary"
                style={{ marginLeft: 8 }}>
                {loading ? "Fetching..." : "Fetch Device Data"}
              </button>
            </div>
            {deviceGoogleError && (
              <div className="error-message" style={{ marginTop: 4 }}>
                {deviceGoogleError}
              </div>
            )}
            {deviceGoogleCsv && (
              <div style={{ marginTop: 8 }}>
                <h4>Preview (first 5 rows):</h4>
                <table className="preview-table">
                  <thead>
                    <tr>
                      <th>Patient ID</th>
                      <th>Test Name</th>
                      <th>Test Value</th>
                      <th>Test Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deviceGoogleCsv.preview.map((row, idx) => (
                      <tr key={idx}>
                        <td>{row.patientId}</td>
                        <td>{row.testName}</td>
                        <td>{row.testValue}</td>
                        <td>{row.testDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button
                  onClick={importData}
                  disabled={loading}
                  className="btn-primary"
                  style={{ marginTop: 8 }}>
                  {loading ? "Importing..." : "Import Device Data"}
                </button>
              </div>
            )}
          </div>
        </div>
        <p style={{ fontSize: "0.9em", color: "#666" }}>
          Format: First column is test date. Second column is a string like{" "}
          <br />
          <code>12345,Glucose,5.6,rawdata</code> (raw value ignored).
          <br />
          Only Patient ID, Test Name, Test Value, and Test Date are imported.
        </p>
      </div>
      {/* Step 1: File Selection */}
      <div className="import-step">
        <div className="step-header">
          <span className={`step-number ${step >= 1 ? "active" : ""}`}>1</span>
          <h3>Select CSV File</h3>
        </div>

        <div className="file-input-container">
          <input
            type="file"
            accept=".csv"
            onChange={handleFileSelect}
            id="csv-file-input"
            className="file-input"
          />
          <label htmlFor="csv-file-input" className="file-input-label">
            {selectedFile ? selectedFile.name : "Choose CSV File"}
          </label>
        </div>

        {selectedFile && (
          <div className="file-info">
            <p>
              Selected: {selectedFile.name} (
              {(selectedFile.size / 1024).toFixed(1)} KB)
            </p>
            <button
              onClick={analyzeFile}
              disabled={loading}
              className="btn-primary">
              {loading ? "Analyzing..." : "Analyze File"}
            </button>
          </div>
        )}
      </div>

      {/* Step 2: Column Mapping (for both file and Google Drive) */}
      {(csvData || googleDriveCsv) && step >= 2 && (
        <div className="import-step">
          <div className="step-header">
            <span className={`step-number ${step >= 2 ? "active" : ""}`}>
              2
            </span>
            <h3>Verify Column Mapping</h3>
          </div>
          <div className="csv-info">
            <p>
              Found {csvData ? csvData.totalRows : googleDriveCsv.totalRows}{" "}
              rows and{" "}
              {csvData ? csvData.columns.length : googleDriveCsv.columns.length}{" "}
              columns
            </p>
          </div>
          <div className="mapping-section">
            <h4>Column Mapping</h4>
            <p>Map your CSV columns to the standard fields:</p>
            <div className="mapping-grid">
              {standardFields.map((field) => (
                <div key={field.key} className="mapping-row">
                  <label
                    className={`field-label ${
                      field.required ? "required" : ""
                    }`}>
                    {field.label} {field.required && "*"}
                  </label>
                  <select
                    value={columnMapping[field.key] || ""}
                    onChange={(e) => updateMapping(field.key, e.target.value)}
                    className="column-select">
                    <option value="">Not mapped</option>
                    {(csvData ? csvData.columns : googleDriveCsv.columns).map(
                      (column) => (
                        <option key={column} value={column}>
                          {column}
                        </option>
                      )
                    )}
                  </select>
                  {columnMapping[field.key] &&
                    (csvData
                      ? csvData.preview.length > 0
                      : googleDriveCsv.preview.length > 0) && (
                      <span className="sample-data">
                        Sample:{" "}
                        {csvData
                          ? csvData.preview[0][columnMapping[field.key]]
                          : googleDriveCsv.preview[0][columnMapping[field.key]]}
                      </span>
                    )}
                </div>
              ))}
            </div>
            {(csvData
              ? csvData.preview.length > 0
              : googleDriveCsv.preview.length > 0) && (
              <div className="preview-section">
                <h4>Data Preview</h4>
                <div className="preview-table">
                  <table>
                    <thead>
                      <tr>
                        {(csvData
                          ? csvData.columns
                          : googleDriveCsv.columns
                        ).map((column) => (
                          <th key={column}>{column}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(csvData ? csvData.preview : googleDriveCsv.preview).map(
                        (row, index) => (
                          <tr key={index}>
                            {(csvData
                              ? csvData.columns
                              : googleDriveCsv.columns
                            ).map((column) => (
                              <td key={column}>{row[column]}</td>
                            ))}
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            <div className="import-controls">
              <button onClick={resetImport} className="btn-secondary">
                Start Over
              </button>
              <button
                onClick={importData}
                disabled={
                  loading ||
                  !columnMapping.patientId ||
                  !columnMapping.testValue
                }
                className="btn-primary">
                {loading ? "Importing..." : "Import Data"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Import Results */}
      {importResult && step >= 3 && (
        <div className="import-step">
          <div className="step-header">
            <span className={`step-number ${step >= 3 ? "active" : ""}`}>
              3
            </span>
            <h3>Import Complete</h3>
          </div>

          <div className="import-results">
            <div className="success-message">{importResult.message}</div>

            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-number">
                  {importResult.stats.totalRows}
                </span>
                <span className="stat-label">Total Rows</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">
                  {importResult.stats.processedRows}
                </span>
                <span className="stat-label">Processed</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">
                  {importResult.stats.patientsAdded}
                </span>
                <span className="stat-label">New Patients</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">
                  {importResult.stats.testResultsAdded}
                </span>
                <span className="stat-label">Test Results</span>
              </div>
              {importResult.stats.duplicatesSkipped > 0 && (
                <div className="stat-item">
                  <span className="stat-number">
                    {importResult.stats.duplicatesSkipped}
                  </span>
                  <span className="stat-label">Duplicates Skipped</span>
                </div>
              )}
              {importResult.stats.testTypesCreated > 0 && (
                <div className="stat-item">
                  <span className="stat-number">
                    {importResult.stats.testTypesCreated}
                  </span>
                  <span className="stat-label">New Test Types</span>
                </div>
              )}
            </div>

            {importResult.stats.errors.length > 0 && (
              <div className="errors-section">
                <h4>Errors ({importResult.stats.errors.length})</h4>
                <div className="error-list">
                  {importResult.stats.errors
                    .slice(0, 10)
                    .map((error, index) => (
                      <div key={index} className="error-item">
                        {error}
                      </div>
                    ))}
                  {importResult.stats.errors.length > 10 && (
                    <div className="error-item">
                      ... and {importResult.stats.errors.length - 10} more
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="final-actions">
              <button onClick={resetImport} className="btn-primary">
                Import Another File
              </button>
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
          <p>Processing your CSV file...</p>
        </div>
      )}
    </div>
  );
};

export default CSVImport;
