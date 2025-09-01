// Minimal server test
const express = require("express");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3001;

console.log("Starting minimal server test...");

app.get("/test", (req, res) => {
  res.json({ message: "Server is working!" });
});

app.listen(PORT, () => {
  console.log(`✅ Minimal server running on port ${PORT}`);
  console.log(`🔗 Test URL: http://localhost:${PORT}/test`);
});

console.log("Server setup complete, waiting for listen callback...");
