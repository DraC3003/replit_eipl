// Simple test to check Excel API response
const fetch = require("node-fetch");

async function testExcelAPI() {
  try {
    // First login to get token
    const loginResponse = await fetch("http://localhost:3001/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: "admin",
        password: "admin123",
      }),
    });

    const loginResult = await loginResponse.json();
    console.log("Login result:", loginResult);

    if (loginResult.success) {
      // Get Excel report
      const excelResponse = await fetch(
        "http://localhost:3001/api/reports/excel",
        {
          headers: {
            Authorization: `Bearer ${loginResult.token}`,
          },
        }
      );

      const excelResult = await excelResponse.json();
      console.log("Excel API response:");
      console.log("Success:", excelResult.success);
      console.log("First few rows:");
      if (excelResult.data && excelResult.data.length > 0) {
        excelResult.data.slice(0, 5).forEach((row, index) => {
          console.log(`Row ${index}:`, row);
        });
      }
    }
  } catch (error) {
    console.error("Error:", error);
  }
}

testExcelAPI();
