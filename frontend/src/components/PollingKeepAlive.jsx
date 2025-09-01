import React, { useEffect, useState } from "react";

// Change this endpoint to your actual backend API route
const API_ENDPOINT = "https://eipl-backend.onrender.com/";
const POLL_INTERVAL = 10 * 1000; // 10 seconds (for quick testing)

export default function PollingKeepAlive() {
  const [status, setStatus] = useState("Initializing...");

  useEffect(() => {
    const ping = () => {
      fetch(API_ENDPOINT)
        .then((res) => {
          if (res.ok) {
            setStatus(`Pinged at ${new Date().toLocaleTimeString()}`);
          } else {
            setStatus("Ping failed");
          }
        })
        .catch(() => setStatus("Ping error"));
    };
    ping(); // Initial ping
    const interval = setInterval(ping, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ fontSize: "0.9em", color: "#888" }}>
      <b>Keep-Alive Status:</b> {status}
    </div>
  );
}
