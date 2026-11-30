"use client";

import { useState } from "react";
import * as client from "./client";

export default function DatabaseStatus() {
  const [status, setStatus] = useState("");

  const checkStatus = async () => {
    try {
      const result = await client.fetchDatabaseStatus();

      setStatus(
        result.connected
          ? `Connected to MongoDB: ${result.database}`
          : "MongoDB is not connected",
      );
    } catch {
      setStatus("Unable to reach the server");
    }
  };

  return (
    <div id="wd-database-status" className="mb-4">
      <h3>Connecting to MongoDB</h3>

      <button
        id="wd-check-database-status"
        onClick={checkStatus}
        className="rounded bg-blue-600 px-3 py-1.5 text-white"
      >
        Check Database Status
      </button>

      <p className="mt-2">{status}</p>
    </div>
  );
}
