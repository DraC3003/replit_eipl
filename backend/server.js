const axios = require("axios");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const csvParser = require("csv-parser");
const fs = require("fs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

// Import models
const Patient = require("./models/Patient");
const TestType = require("./models/TestType");
const TestResult = require("./models/TestResult");

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// JWT Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: "Access token required" });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: "Invalid or expired token" });
    }
    req.user = user;
    next();
  });
};

// Login endpoint (unprotected)
app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    // Simple hardcoded authentication for now
    // In production, hash passwords and store in database
    if (
      username === process.env.ADMIN_USERNAME &&
      password === process.env.ADMIN_PASSWORD
    ) {
      const token = jwt.sign(
        { username: username, role: "admin" },
        process.env.JWT_SECRET,
        { expiresIn: "24h" }
      );

      res.json({
        success: true,
        token: token,
        user: { username, role: "admin" },
      });
    } else {
      res.status(401).json({
        success: false,
        error: "Invalid credentials",
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Authentication failed",
    });
  }
});

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "text/csv" || file.originalname.endsWith(".csv")) {
      cb(null, true);
    } else {
      cb(null, false);
      return cb(new Error("Only CSV files are allowed!"));
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

// Create uploads directory if it doesn't exist
const uploadsDir = "uploads";
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Basic health check route
app.get("/", (req, res) => {
  res.json({
    message: "Medical Test Management API is running!",
    status: "OK",
    timestamp: new Date().toISOString(),
  });
});

// Patient Routes
// Update patient
app.put("/api/patients/:patientId", authenticateToken, async (req, res) => {
  try {
    const updatedPatient = await Patient.findOneAndUpdate(
      { patientId: req.params.patientId },
      req.body,
      { new: true }
    );
    if (!updatedPatient) {
      return res.status(404).json({ error: "Patient not found" });
    }
    res.json(updatedPatient);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete patient
app.delete("/api/patients/:patientId", authenticateToken, async (req, res) => {
  try {
    const deletedPatient = await Patient.findOneAndDelete({
      patientId: req.params.patientId,
    });
    if (!deletedPatient) {
      return res.status(404).json({ error: "Patient not found" });
    }
    res.json({ message: "Patient deleted successfully" });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});
app.get("/api/patients", authenticateToken, async (req, res) => {
  try {
    const patients = await Patient.find().sort({ lastName: 1, firstName: 1 });
    res.json(patients);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/patients", authenticateToken, async (req, res) => {
  try {
    const patient = new Patient(req.body);
    await patient.save();
    res.status(201).json(patient);
  } catch (error) {
    if (error.code === 11000) {
      res.status(400).json({ error: "Patient ID already exists" });
    } else {
      res.status(400).json({ error: error.message });
    }
  }
});

app.get("/api/patients/:patientId", authenticateToken, async (req, res) => {
  try {
    const patient = await Patient.findOne({ patientId: req.params.patientId });
    if (!patient) {
      return res.status(404).json({ error: "Patient not found" });
    }
    res.json(patient);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Test Type Routes
app.get("/api/test-types", authenticateToken, async (req, res) => {
  try {
    const testTypes = await TestType.find().sort({ testName: 1 });
    res.json(testTypes);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/test-types", authenticateToken, async (req, res) => {
  try {
    const testTypeData = { ...req.body };

    // Process gender-specific ranges
    if (testTypeData.useGenderSpecificRanges && testTypeData.genderRanges) {
      testTypeData.genderSpecificRanges = [];

      Object.entries(testTypeData.genderRanges).forEach(([gender, ranges]) => {
        if (ranges.normalMin && ranges.normalMax) {
          testTypeData.genderSpecificRanges.push({
            gender,
            normalMin: parseFloat(ranges.normalMin),
            normalMax: parseFloat(ranges.normalMax),
            criticalLow: ranges.criticalLow
              ? parseFloat(ranges.criticalLow)
              : null,
            criticalHigh: ranges.criticalHigh
              ? parseFloat(ranges.criticalHigh)
              : null,
          });
        }
      });

      // Clean up the temporary genderRanges object
      delete testTypeData.genderRanges;
    }

    const testType = new TestType(testTypeData);
    await testType.save();
    res.status(201).json(testType);
  } catch (error) {
    if (error.code === 11000) {
      res.status(400).json({ error: "Test type already exists" });
    } else {
      res.status(400).json({ error: error.message });
    }
  }
});

// Update test type
app.put("/api/test-types/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const testTypeData = { ...req.body };

    // Process gender-specific ranges
    if (testTypeData.useGenderSpecificRanges && testTypeData.genderRanges) {
      testTypeData.genderSpecificRanges = [];

      Object.entries(testTypeData.genderRanges).forEach(([gender, ranges]) => {
        if (ranges.normalMin && ranges.normalMax) {
          testTypeData.genderSpecificRanges.push({
            gender,
            normalMin: parseFloat(ranges.normalMin),
            normalMax: parseFloat(ranges.normalMax),
            criticalLow: ranges.criticalLow
              ? parseFloat(ranges.criticalLow)
              : null,
            criticalHigh: ranges.criticalHigh
              ? parseFloat(ranges.criticalHigh)
              : null,
          });
        }
      });

      // Clean up the temporary genderRanges object
      delete testTypeData.genderRanges;
    }

    const updatedTestType = await TestType.findByIdAndUpdate(id, testTypeData, {
      new: true,
    });

    if (updatedTestType) {
      res.json(updatedTestType);
    } else {
      res.status(404).json({ error: "Test type not found" });
    }
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete test type
app.delete("/api/test-types/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const deletedTestType = await TestType.findByIdAndDelete(id);

    if (deletedTestType) {
      res.json({ message: "Test type deleted successfully" });
    } else {
      res.status(404).json({ error: "Test type not found" });
    }
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Test Result Routes
app.get("/api/test-results", authenticateToken, async (req, res) => {
  try {
    let query = {};
    if (req.query.patientId) {
      query.patientId = req.query.patientId;
    }

    const results = await TestResult.find(query)
      .populate(
        "testTypeId",
        "testName displayName unit normalMin normalMax criticalLow criticalHigh description useGenderSpecificRanges genderSpecificRanges"
      )
      .sort({ testDate: -1 });

    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/test-results", authenticateToken, async (req, res) => {
  try {
    const testResult = new TestResult(req.body);
    await testResult.save();

    // Populate the test type information before sending response
    await testResult.populate(
      "testTypeId",
      "testName unit normalMin normalMax criticalLow criticalHigh description useGenderSpecificRanges genderSpecificRanges"
    );

    res.status(201).json(testResult);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// CSV Preview endpoint
app.post(
  "/api/csv/preview",
  authenticateToken,
  upload.single("csvFile"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No CSV file provided" });
      }

      const filePath = req.file.path;
      const results = [];
      const preview = [];

      fs.createReadStream(filePath)
        .pipe(csvParser())
        .on("data", (data) => {
          results.push(data);
          if (preview.length < 5) {
            // Preview first 5 rows
            preview.push(data);
          }
        })
        .on("end", () => {
          // Clean up uploaded file
          fs.unlinkSync(filePath);

          // Detect columns
          const columns = results.length > 0 ? Object.keys(results[0]) : [];

          // Intelligent column mapping
          const columnMapping = detectColumnMapping(columns);

          res.json({
            success: true,
            totalRows: results.length,
            columns: columns,
            preview: preview,
            detectedMapping: columnMapping,
            message: `Successfully analyzed CSV with ${results.length} rows and ${columns.length} columns`,
          });
        })
        .on("error", (error) => {
          // Clean up uploaded file
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
          res
            .status(400)
            .json({ error: `CSV parsing error: ${error.message}` });
        });
    } catch (error) {
      res.status(500).json({ error: `Server error: ${error.message}` });
    }
  }
);

// CSV Import endpoint
app.post(
  "/api/csv/import",
  authenticateToken,
  upload.single("csvFile"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No CSV file provided" });
      }

      const filePath = req.file.path;
      const { columnMapping, checkDuplicates = true } = req.body;

      // Parse column mapping if it's a string
      let mapping = columnMapping;
      if (typeof columnMapping === "string") {
        mapping = JSON.parse(columnMapping);
      }

      const results = [];
      const importStats = {
        totalRows: 0,
        processedRows: 0,
        patientsAdded: 0,
        patientsUpdated: 0,
        testResultsAdded: 0,
        duplicatesSkipped: 0,
        testTypesCreated: 0,
        errors: [],
      };

      // Read all CSV data
      fs.createReadStream(filePath)
        .pipe(csvParser())
        .on("data", (data) => {
          results.push(data);
        })
        .on("end", async () => {
          // Clean up uploaded file
          fs.unlinkSync(filePath);

          importStats.totalRows = results.length;

          try {
            // Process each row
            for (let i = 0; i < results.length; i++) {
              const row = results[i];

              try {
                // Map columns to standard fields
                const mappedData = mapRowData(row, mapping);

                if (!mappedData.patientId || !mappedData.testValue) {
                  importStats.errors.push(
                    `Row ${i + 1}: Missing required data`
                  );
                  continue;
                }

                // Add/update patient
                const patientData = {
                  patientId: mappedData.patientId,
                  firstName: mappedData.firstName || null,
                  lastName: mappedData.lastName || null,
                  age: mappedData.age ? parseFloat(mappedData.age) : null,
                  gender: mappedData.gender || null,
                  phone: mappedData.phone || null,
                  email: mappedData.email || null,
                };

                // Check if patient exists
                const existingPatient = await Patient.findOne({
                  patientId: patientData.patientId,
                });

                if (!existingPatient) {
                  const newPatient = new Patient(patientData);
                  await newPatient.save();
                  importStats.patientsAdded++;
                } else {
                  // Update existing patient with new info
                  Object.keys(patientData).forEach((key) => {
                    if (patientData[key] !== null && key !== "patientId") {
                      existingPatient[key] = patientData[key];
                    }
                  });
                  await existingPatient.save();
                  importStats.patientsUpdated++;
                }

                // Create or get test type
                if (mappedData.testName) {
                  let testType = await TestType.findOne({
                    testName: mappedData.testName,
                  });

                  if (!testType) {
                    testType = new TestType({
                      testName: mappedData.testName,
                      unit: mappedData.unit || null,
                      normalMin: null, // User must configure
                      normalMax: null, // User must configure
                      description: `Imported: ${mappedData.testName}`,
                    });
                    await testType.save();
                    importStats.testTypesCreated++;
                  }

                  // Add test result
                  const testResultData = {
                    patientId: mappedData.patientId,
                    testTypeId: testType._id,
                    testValue: {
                      value: parseFloat(mappedData.testValue),
                      deviceId: mappedData.deviceId || null,
                    },
                    testDate: mappedData.testDate || new Date(),
                    labTechnician: mappedData.labTechnician || null,
                    notes: mappedData.notes || null,
                  };

                  // Check for duplicates if requested

                  let isDuplicate = false;
                  if (checkDuplicates === "true" || checkDuplicates === true) {
                    const existingResult = await TestResult.findOne({
                      patientId: testResultData.patientId,
                      testTypeId: testResultData.testTypeId,
                      "testValue.value": testResultData.testValue.value,
                      "testValue.deviceId":
                        testResultData.testValue.deviceId || null,
                      testDate: new Date(testResultData.testDate).toISOString(),
                    });

                    if (existingResult) {
                      isDuplicate = true;
                      importStats.duplicatesSkipped++;
                    }
                  }

                  if (!isDuplicate) {
                    const newTestResult = new TestResult(testResultData);
                    await newTestResult.save();
                    importStats.testResultsAdded++;
                  }
                }

                importStats.processedRows++;
              } catch (rowError) {
                importStats.errors.push(`Row ${i + 1}: ${rowError.message}`);
              }
            }

            res.json({
              success: true,
              stats: importStats,
              message: `Import completed! Processed ${importStats.processedRows}/${importStats.totalRows} rows. Added ${importStats.patientsAdded} patients, ${importStats.testResultsAdded} test results.`,
            });
          } catch (error) {
            res
              .status(500)
              .json({ error: `Import processing error: ${error.message}` });
          }
        })
        .on("error", (error) => {
          // Clean up uploaded file
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
          res
            .status(400)
            .json({ error: `CSV parsing error: ${error.message}` });
        });
    } catch (error) {
      res.status(500).json({ error: `Server error: ${error.message}` });
    }
  }
);
// Proxy endpoint to fetch Google Drive CSV (bypass CORS)
// Proxy endpoint to fetch Google Drive or Google Sheets CSV (bypass CORS)
app.post("/api/csv/fetch-google-drive", authenticateToken, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url || typeof url !== "string") {
      return res
        .status(400)
        .json({ error: "Missing or invalid Google Drive/Sheets URL" });
    }

    let fetchUrl = null;
    // Google Sheets: https://docs.google.com/spreadsheets/d/SHEET_ID/edit?usp=sharing
    const sheetsMatch = url.match(
      /https?:\/\/docs\.google\.com\/spreadsheets\/d\/([\w-]+)/
    );
    if (sheetsMatch && sheetsMatch[1]) {
      const sheetId = sheetsMatch[1];
      fetchUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
    } else {
      // Google Drive file: https://drive.google.com/file/d/FILE_ID/view?usp=sharing
      let fileId = null;
      const match = url.match(/\/d\/([\w-]+)/);
      if (match && match[1]) fileId = match[1];
      else if (url.includes("id=")) fileId = url.split("id=")[1].split("&")[0];
      if (!fileId)
        return res
          .status(400)
          .json({ error: "Invalid Google Drive/Sheets link format" });
      fetchUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;
    }

    // Fetch CSV file from Google Drive or Google Sheets
    const response = await axios.get(fetchUrl, { responseType: "text" });
    if (!response.data)
      return res
        .status(400)
        .json({ error: "No data received from Google Drive/Sheets" });
    res.set("Content-Type", "text/csv");
    res.send(response.data);
  } catch (err) {
    res.status(500).json({
      error:
        "Failed to fetch CSV: " + (err.response?.statusText || err.message),
    });
  }
});
// Excel Report Generation endpoint - SIMPLIFIED VERSION

app.get("/api/reports/excel", authenticateToken, async (req, res) => {
  try {
    // Get all patients with their test results
    const patients = await Patient.find().sort({ lastName: 1, firstName: 1 });
    const testResults = await TestResult.find()
      .populate(
        "testTypeId",
        "testName unit normalMin normalMax criticalLow criticalHigh description useGenderSpecificRanges genderSpecificRanges"
      )
      .sort({ testDate: -1 });

    // Create Excel data structure
    const excelData = [];

    // Add headers
    excelData.push([
      "Patient ID",
      "Patient Name",
      "Age",
      "Gender",
      "Test Name",
      "Test Value",
      "Unit",
      "Normal Range",
      "Status",
      "Test Date",
    ]);

    // Process each test result
    for (const result of testResults) {
      // Find the patient for this result
      const patient = patients.find((p) => p.patientId === result.patientId);

      if (patient && result.testTypeId) {
        const testType = result.testTypeId;
        const testValue = result.testValue;

        // Extract numeric value from compound testValue object
        const numericValue =
          typeof testValue === "object" && testValue.value !== undefined
            ? testValue.value
            : testValue;

        // Format display value (deviceId->value format)
        const displayValue =
          typeof testValue === "object" && testValue.deviceId
            ? `${testValue.deviceId}->${testValue.value}`
            : numericValue;

        // Calculate status using numeric value
        let status = "Unknown";
        let statusColor = "gray";

        // Initialize ranges
        let minRange = testType.normalMin;
        let maxRange = testType.normalMax;
        let criticalLow = testType.criticalLow;
        let criticalHigh = testType.criticalHigh;
        let rangesConfigured = false;

        // Check if we have gender-specific ranges
        if (
          testType.useGenderSpecificRanges &&
          testType.genderSpecificRanges &&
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
            criticalLow = genderRange.criticalLow;
            criticalHigh = genderRange.criticalHigh;
            rangesConfigured = minRange !== null && maxRange !== null;
          }
        } else {
          // Use base ranges if no gender-specific ranges
          rangesConfigured =
            testType.normalMin !== null && testType.normalMax !== null;
        }

        // Calculate status if ranges are configured
        if (rangesConfigured) {
          if (criticalHigh && numericValue >= criticalHigh) {
            status = "CRITICAL HIGH";
            statusColor = "critical_high"; // dark red/maroon
          } else if (criticalLow && numericValue <= criticalLow) {
            status = "CRITICAL LOW";
            statusColor = "critical_low"; // dark blue
          } else if (numericValue > maxRange) {
            status = "HIGH";
            statusColor = "high"; // light red
          } else if (numericValue < minRange) {
            status = "LOW";
            statusColor = "low"; // blue
          } else {
            status = "NORMAL";
            statusColor = "normal"; // green
          }
        } else {
          status = "NEEDS CONFIG";
          statusColor = "needs_config"; // purple
        }

        // Format patient name
        const patientName = `${patient.firstName || ""} ${
          patient.lastName || ""
        }`.trim();

        // Format normal range using the actual ranges used for calculation
        const normalRange =
          rangesConfigured && minRange !== null && maxRange !== null
            ? `${minRange} - ${maxRange}`
            : "Not defined";

        excelData.push([
          patient.patientId,
          patientName,
          patient.age || "N/A",
          patient.gender || "N/A",
          testType.testName,
          displayValue, // Use formatted display value instead of raw testValue
          testType.unit || "",
          normalRange,
          status,
          new Date(result.testDate).toLocaleDateString(),
          statusColor, // This will be used by frontend for color coding
        ]);
      }
    }

    res.json({
      success: true,
      data: excelData,
      message: `Generated report with ${excelData.length - 1} test results`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `Failed to generate Excel report: ${error.message}`,
    });
  }
});

// Helper functions
function detectColumnMapping(columns) {
  const mapping = {};
  const patterns = {
    patientId: [
      "patient_id",
      "patientid",
      "patient id",
      "pid",
      "id",
      "patient_id_biocheq",
      "barcode_id",
    ],
    firstName: ["first_name", "firstname", "first name", "fname"],
    lastName: ["last_name", "lastname", "last name", "lname"],
    name: [
      "name",
      "full_name",
      "patient_name",
      "full name",
      "patient name",
      "complete_name",
    ],
    age: ["age", "patient_age", "age_years", "years"],
    gender: ["gender", "sex", "patient_gender", "male_female", "m/f"],
    phone: ["phone", "phone_number", "contact", "mobile", "cell", "telephone"],
    email: ["email", "email_address", "e-mail", "mail"],
    testName: [
      "test_name",
      "testname",
      "test name",
      "test_type",
      "test type",
      "parameters",
      "analyte",
      "test",
      "parameter",
    ],
    testValue: [
      "test_value",
      "testvalue",
      "test value",
      "value",
      "result",
      "reading",
      "measurement",
      "concentration",
      "level",
    ],
    unit: ["unit", "units", "measurement_unit", "test_unit"],
    testDate: [
      "date",
      "test_date",
      "testdate",
      "test date",
      "date_time",
      "timestamp",
      "collection_date",
    ],
    labTechnician: ["lab_technician", "lab_tech", "technician", "operator"],
    notes: ["notes", "comments", "remarks", "observation"],
  };

  Object.keys(patterns).forEach((field) => {
    const fieldPatterns = patterns[field];
    for (const column of columns) {
      const columnLower = column.toLowerCase().trim();
      for (const pattern of fieldPatterns) {
        if (
          columnLower === pattern ||
          columnLower.includes(pattern) ||
          pattern.includes(columnLower)
        ) {
          mapping[field] = column;
          break;
        }
      }
      if (mapping[field]) break;
    }
  });

  return mapping;
}

function mapRowData(row, mapping) {
  const mapped = {};

  Object.keys(mapping).forEach((field) => {
    const column = mapping[field];
    if (column && row[column] !== undefined) {
      let value = row[column];

      // Clean and convert data based on field type
      if (typeof value === "string") {
        value = value.trim();
      }

      // Handle name splitting
      if (field === "name" && value) {
        const nameParts = value.split(" ");
        mapped.firstName = nameParts[0];
        mapped.lastName = nameParts.slice(1).join(" ");
      } else {
        mapped[field] = value;
      }
    }
  });

  // Convert age to number
  if (mapped.age) {
    const ageNum = parseFloat(mapped.age);
    mapped.age = isNaN(ageNum) ? null : ageNum;
  }

  // Parse test date in 'DD-MM-YYYY HH:mm', 'DD-MM-YYYY', 'MM/DD/YYYY', 'M/D/YYYY' formats
  if (mapped.testDate) {
    let date = null;
    // Try DD-MM-YYYY HH:mm or DD-MM-YYYY
    let match =
      /^([0-9]{2})-([0-9]{2})-([0-9]{4})(?:\s+([0-9]{2}):([0-9]{2}))?$/.exec(
        mapped.testDate
      );
    if (match) {
      const day = parseInt(match[1], 10);
      const month = parseInt(match[2], 10) - 1;
      const year = parseInt(match[3], 10);
      const hour = match[4] ? parseInt(match[4], 10) : 0;
      const min = match[5] ? parseInt(match[5], 10) : 0;
      date = new Date(year, month, day, hour, min);
    } else {
      // Try MM/DD/YYYY or M/D/YYYY
      match = /^([0-9]{1,2})\/([0-9]{1,2})\/([0-9]{4})$/.exec(mapped.testDate);
      if (match) {
        const month = parseInt(match[1], 10) - 1;
        const day = parseInt(match[2], 10);
        const year = parseInt(match[3], 10);
        date = new Date(year, month, day);
      } else {
        // Fallback: try native Date parsing
        const d = new Date(mapped.testDate);
        if (!isNaN(d.getTime())) date = d;
      }
    }
    mapped.testDate = date && !isNaN(date.getTime()) ? date : undefined;
  }

  return mapped;
}

// Connect to MongoDB and start server
const connectDB = async () => {
  try {
    console.log("🔄 Attempting to connect to MongoDB...");
    console.log(
      "📍 MongoDB URI:",
      process.env.MONGODB_URI ? "✅ Found" : "❌ Missing"
    );

    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000, // 5 second timeout
      socketTimeoutMS: 45000, // 45 second socket timeout
    });
    console.log("✅ Connected to MongoDB Atlas successfully!");
  } catch (error) {
    console.error("❌ MongoDB connection failed:", error.message);
    console.error("🔍 Full error:", error);
    process.exit(1);
  }
};

const PORT = process.env.PORT || 3001;

const startServer = async () => {
  console.log("🚀 Starting Medical Test Management Server...");
  console.log("🔧 Environment check:");
  console.log("  - PORT:", PORT, process.env.PORT ? "(from env)" : "(default)");
  console.log(
    "  - JWT_SECRET:",
    process.env.JWT_SECRET ? "✅ Set" : "❌ Missing"
  );

  await connectDB();

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🎉 Server successfully running on port ${PORT}`);
    console.log(`🌐 Server available at: http://0.0.0.0:${PORT}`);
    console.log(`🔐 Authentication: JWT enabled`);
    console.log(`📊 API endpoints protected and ready!`);
  });
};

// Add this endpoint to your existing server.js

// Complete Database Wipe endpoint
app.post("/api/admin/wipe-database", authenticateToken, async (req, res) => {
  try {
    const { confirmation } = req.body;

    // Security check - require explicit confirmation
    if (confirmation !== "WIPE_ALL_DATA_PERMANENTLY") {
      return res.status(400).json({
        error:
          "Invalid confirmation. This action requires explicit confirmation.",
      });
    }

    // Delete all data in order (respecting foreign key constraints)
    await TestResult.deleteMany({});
    await TestType.deleteMany({});
    await Patient.deleteMany({});

    res.json({
      success: true,
      message:
        "Database completely wiped. All patients, test types, and test results have been permanently deleted.",
      timestamp: new Date().toISOString(),
      warning: "This action cannot be undone!",
    });
  } catch (error) {
    console.error("Database wipe error:", error);
    res.status(500).json({
      success: false,
      error: `Failed to wipe database: ${error.message}`,
    });
  }
});

// Delete all patients only (keep test types and ranges)
app.post(
  "/api/admin/delete-all-patients",
  authenticateToken,
  async (req, res) => {
    try {
      const { confirmation } = req.body;
      if (confirmation !== "DELETE_ALL_PATIENTS") {
        return res.status(400).json({
          error:
            "Invalid confirmation. This action requires explicit confirmation.",
        });
      }
      await Patient.deleteMany({});
      await TestResult.deleteMany({}); // Optionally also delete all test results
      res.json({
        success: true,
        message:
          "All patients and their test results have been deleted. Test types and ranges are preserved.",
        timestamp: new Date().toISOString(),
        warning: "This action cannot be undone!",
      });
    } catch (error) {
      console.error("Delete all patients error:", error);
      res.status(500).json({
        success: false,
        error: `Failed to delete all patients: ${error.message}`,
      });
    }
  }
);

// Reset Database with Sample Data endpoint (optional)
app.post(
  "/api/admin/reset-with-sample-data",
  authenticateToken,
  async (req, res) => {
    try {
      const { confirmation } = req.body;

      if (confirmation !== "RESET_WITH_SAMPLE_DATA") {
        return res.status(400).json({
          error: "Invalid confirmation.",
        });
      }

      // First wipe everything
      await TestResult.deleteMany({});
      await TestType.deleteMany({});
      await Patient.deleteMany({});

      // Add sample test types (NO preset ranges - user configures)
      const sampleTestTypes = [
        {
          testName: "Blood Glucose",
          unit: "mg/dL",
          description: "Fasting blood glucose test",
        },
        {
          testName: "Hemoglobin",
          unit: "g/dL",
          description: "Hemoglobin concentration test",
        },
        {
          testName: "Total Cholesterol",
          unit: "mg/dL",
          description: "Total cholesterol measurement",
        },
      ];

      const createdTestTypes = [];
      for (const testType of sampleTestTypes) {
        const newTestType = new TestType(testType);
        const saved = await newTestType.save();
        createdTestTypes.push(saved);
      }

      // Add sample patients
      const samplePatients = [
        {
          patientId: "SAMPLE001",
          firstName: "John",
          lastName: "Doe",
          age: 45,
          gender: "Male",
          phone: "+1-555-0123",
          email: "john.doe@example.com",
        },
        {
          patientId: "SAMPLE002",
          firstName: "Jane",
          lastName: "Smith",
          age: 32,
          gender: "Female",
          phone: "+1-555-0124",
          email: "jane.smith@example.com",
        },
      ];

      for (const patient of samplePatients) {
        const newPatient = new Patient(patient);
        await newPatient.save();
      }

      res.json({
        success: true,
        message: "Database reset with sample data successfully!",
        data: {
          testTypes: createdTestTypes.length,
          patients: samplePatients.length,
          testResults: 0,
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: `Failed to reset database: ${error.message}`,
      });
    }
  }
);

startServer();
