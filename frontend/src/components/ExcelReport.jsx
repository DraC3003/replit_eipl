import React, { useState } from "react";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import ApiService from "../services/ApiService";
import "./ExcelReport.css";

// Updated Excel Report with vibrant colors - v2

const ExcelReport = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generateExcelReport = async () => {
    setLoading(true);
    setError("");

    try {
      const result = await ApiService.getExcelReport();

      if (!result.success) {
        throw new Error(result.error || "Failed to generate report");
      }

      // Create workbook and worksheet with ExcelJS
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Medical Test Results");

      // Set worksheet properties
      worksheet.properties.defaultRowHeight = 20;

      // Add headers with styling
      // Change
      //  'Normal Range' to 'Biological Reference' in headers
      const headers = result.data[0]
        .slice(0, -1)
        .map((h) => (h === "Normal Range" ? "Biological Reference" : h)); // Remove color info
      const headerRow = worksheet.addRow(headers);

      // Style header row
      headerRow.font = { bold: true, color: { argb: "FFFFFF" }, size: 12 };
      headerRow.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "4472C4" },
      };
      headerRow.alignment = { horizontal: "center", vertical: "middle" };

      // Add borders to header
      headerRow.eachCell((cell) => {
        cell.border = {
          top: { style: "thin" },
          left: { style: "thin" },
          bottom: { style: "thin" },
          right: { style: "thin" },
        };
      });

      // Add data rows with your new color coding
      result.data.slice(1).forEach((rowData, index) => {
        const colorStatus = rowData[10]; // Color is at index 10, not 11
        const dataRow = rowData.slice(0, -1); // Remove color info

        const row = worksheet.addRow(dataRow);

        // Apply vibrant color scheme based on status
        let fillColor = null;
        let fontColor = { argb: "000000" }; // Default black text

        switch (colorStatus) {
          case "critical_high": // Critical High = dark red/maroon
            fillColor = { argb: "FF8B0000" }; // Dark red/maroon
            fontColor = { argb: "FFFFFF" }; // White text
            break;
          case "critical_low": // Critical Low = dark blue with white text
            fillColor = { argb: "FF0000CC" }; // Dark blue
            fontColor = { argb: "FFFFFF" }; // White text
            break;
          case "high": // High = bright pink/magenta
            fillColor = { argb: "FFFF1493" }; // Deep pink/magenta
            fontColor = { argb: "FFFFFF" }; // White text for contrast
            break;
          case "low": // Low = bright blue
            fillColor = { argb: "FF1E90FF" }; // Dodger blue
            fontColor = { argb: "FFFFFF" }; // White text for contrast
            break;
          case "normal": // Normal = bright lime green
            fillColor = { argb: "FF32CD32" }; // Lime green
            fontColor = { argb: "000000" }; // Black text
            break;
          default: // Needs Config or any unmatched cases
            fillColor = { argb: "FF9370DB" }; // Medium purple
            fontColor = { argb: "FFFFFF" }; // White text
        }

        // Apply color to the entire row with emphasis on critical columns
        row.eachCell((cell, colNumber) => {
          // Test Value (column 6) and Status (column 9) get full color treatment
          if (colNumber === 6 || colNumber === 9) {
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: fillColor,
            };

            cell.font = {
              bold:
                colorStatus === "critical_high" ||
                colorStatus === "critical_low" ||
                (rowData[8] && rowData[8].includes("CRITICAL")),
              color: fontColor,
              size: 11,
            };
          } else {
            // Other columns get lighter treatment
            const lightFillColor = { ...fillColor };
            // Make other columns much lighter based on status
            switch (colorStatus) {
              case "critical_high": // Critical High
                lightFillColor.argb = "FFFFEAEA"; // Very light red
                break;
              case "critical_low": // Critical Low
                lightFillColor.argb = "FFE6E6FF"; // Very light blue
                break;
              case "high": // High
                lightFillColor.argb = "FFFFC0CB"; // Very light pink
                break;
              case "low": // Low
                lightFillColor.argb = "FFEAF4FF"; // Very light sky blue
                break;
              case "normal": // Normal
                lightFillColor.argb = "FFE6FFE6"; // Very light green
                break;
              default: // Needs Config
                lightFillColor.argb = "FFF9F5FF"; // Very light purple
            }

            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: lightFillColor,
            };
            cell.font = { color: { argb: "000000" }, size: 10 };
          }

          // Add borders to all cells
          cell.border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" },
          };

          // Center align certain columns
          if (
            colNumber === 3 ||
            colNumber === 4 ||
            colNumber === 6 ||
            colNumber === 9 ||
            colNumber === 10
          ) {
            cell.alignment = { horizontal: "center", vertical: "middle" };
          } else {
            cell.alignment = { horizontal: "center", vertical: "middle" };
          }
        });
      });

      // Set column widths for better readability
      worksheet.columns = [
        { width: 12 }, // Patient ID
        { width: 25 }, // Patient Name
        { width: 8 }, // Age
        { width: 10 }, // Gender
        { width: 20 }, // Test Name
        { width: 15 }, // Test Value
        { width: 8 }, // Unit
        { width: 18 }, // Normal Range
        { width: 20 }, // Status
        { width: 12 }, // Test Date
      ];

      // Freeze the header row
      worksheet.views = [{ state: "frozen", ySplit: 1 }];

      // Add a title row at the top
      worksheet.insertRow(1, ["MEDICAL TEST RESULTS REPORT"]);
      const titleRow = worksheet.getRow(1);
      titleRow.font = { bold: true, size: 16, color: { argb: "2F5597" } };
      titleRow.alignment = { horizontal: "center", vertical: "middle" };
      worksheet.mergeCells("A1:K1");

      // Add report generation date
      worksheet.insertRow(2, [
        `Generated on: ${new Date().toLocaleDateString()}`,
      ]);
      const dateRow = worksheet.getRow(2);
      dateRow.font = { italic: true, size: 10, color: { argb: "666666" } };
      dateRow.alignment = { horizontal: "center", vertical: "middle" };
      worksheet.mergeCells("A2:K2");

      // Add empty row for spacing
      worksheet.insertRow(3, []);

      // Update freeze pane to account for title rows
      worksheet.views = [{ state: "frozen", ySplit: 4 }];

      // Generate filename with current date
      const now = new Date();
      const filename = `Medical_Test_Report_${now.getFullYear()}-${(
        now.getMonth() + 1
      )
        .toString()
        .padStart(2, "0")}-${now.getDate().toString().padStart(2, "0")}.xlsx`;

      // Generate and download file
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      saveAs(blob, filename);

      alert(
        `Excel report with your custom color scheme generated: ${filename}\n\nColor Legend:\n• Dark Red/Maroon = Critical High\n• Light Red = High\n• Light Green = Normal\n• Blue = Low\n• Dark Blue = Critical Low`
      );
    } catch (err) {
      setError(err.message);
      console.error("Excel generation error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="excel-report"
      style={{ textAlign: "center", marginTop: "40px" }}>
      <button
        className="generate-btn"
        onClick={generateExcelReport}
        disabled={loading}
        style={{
          fontWeight: 700,
          fontSize: "1.1rem",
          padding: "16px 32px",
          background: "#F5C518",
          color: "#18191A",
          borderRadius: "10px",
          border: "none",
          boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
          cursor: "pointer",
          marginBottom: "16px",
        }}>
        {loading ? "Generating..." : "Download Excel Test Report"}
      </button>
      <div style={{ color: "#E0E0E0", fontSize: "1rem", marginTop: "8px" }}>
        Exports as Excel
      </div>
      {error && <div className="error-message"> Error: {error}</div>}
      {loading && <div className="loading-message">Creating ...</div>}
    </div>
  );
};

export default ExcelReport;
