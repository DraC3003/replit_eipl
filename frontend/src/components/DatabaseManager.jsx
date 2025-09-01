import React, { useState } from "react";
import ApiService from "../services/ApiService";
import "./DatabaseManager.css";

const DatabaseManager = () => {
  const [loading, setLoading] = useState(false);
  const [confirmationText, setConfirmationText] = useState("");
  const [showWipeConfirmation, setShowWipeConfirmation] = useState(false);
  const [result, setResult] = useState(null);

  // State for delete all patients
  const [showDeletePatientsConfirmation, setShowDeletePatientsConfirmation] =
    useState(false);
  const [deletePatientsConfirmationText, setDeletePatientsConfirmationText] =
    useState("");
  const [deletePatientsLoading, setDeletePatientsLoading] = useState(false);

  const handleCompleteWipe = async () => {
    if (confirmationText !== "WIPE_ALL_DATA_PERMANENTLY") {
      alert(
        "Please type the exact confirmation text: WIPE_ALL_DATA_PERMANENTLY"
      );
      return;
    }

    if (!window.confirm("This will permanently delete all data. Confirm?")) {
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      await ApiService.wipeDatabase("WIPE_ALL_DATA_PERMANENTLY");

      setResult({
        type: "success",
        message:
          "Database completely wiped! All data has been permanently deleted.",
        details:
          "You now have a completely clean system. Add test types and patients as needed.",
      });
      setConfirmationText("");
      setShowWipeConfirmation(false);
    } catch (error) {
      setResult({
        type: "error",
        message: "Failed to wipe database",
        details: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="database-manager">
      <h2>Database Management</h2>
      <div className="warning-banner">
        <h3>Fresh Start</h3>
        <p>This operation will permanently delete all data</p>
      </div>

      {/* Complete Wipe Section */}
      <div className="management-section danger">
        <h3>Complete Database Wipe</h3>
        <p>
          This will permanently delete <strong>ALL</strong> data from your React
          medical system:
        </p>
        <ul>
          <li>All patients</li>
          <li>All test types (you configure manually)</li>
          <li>All test results</li>
          <li>All configuration data</li>
        </ul>

        {!showWipeConfirmation ? (
          <button
            className="btn-danger"
            onClick={() => setShowWipeConfirmation(true)}>
            Wipe All Data
          </button>
        ) : (
          <div className="confirmation-section">
            <p>
              <strong>Type exactly:</strong>{" "}
              <code>WIPE_ALL_DATA_PERMANENTLY</code>
            </p>
            <input
              type="text"
              value={confirmationText}
              onChange={(e) => setConfirmationText(e.target.value)}
              placeholder="Type confirmation text here..."
              className="confirmation-input"
            />
            <div className="confirmation-buttons">
              <button
                className="btn-danger"
                onClick={handleCompleteWipe}
                disabled={
                  loading || confirmationText !== "WIPE_ALL_DATA_PERMANENTLY"
                }>
                {loading ? "Wiping Database..." : "PERMANENTLY DELETE ALL DATA"}
              </button>
              <button
                className="btn-cancel"
                onClick={() => {
                  setShowWipeConfirmation(false);
                  setConfirmationText("");
                }}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete All Patients Section */}
      <div className="management-section warning">
        <h3>Delete All Patients</h3>
        <p>
          This will permanently delete{" "}
          <strong>ALL patients and their test results</strong> from your system,
          but <strong>test types and ranges will be preserved</strong>.
        </p>
        <ul>
          <li>All patients</li>
          <li>All test results</li>
          <li>
            <strong>Test types and ranges will NOT be deleted</strong>
          </li>
        </ul>
        {!showDeletePatientsConfirmation ? (
          <button
            className="btn-warning"
            onClick={() => setShowDeletePatientsConfirmation(true)}>
            Delete All Patients
          </button>
        ) : (
          <div className="confirmation-section">
            <p>
              <strong>Type exactly:</strong> <code>DELETE_ALL_PATIENTS</code>
            </p>
            <input
              type="text"
              value={deletePatientsConfirmationText}
              onChange={(e) =>
                setDeletePatientsConfirmationText(e.target.value)
              }
              placeholder="Type confirmation text here..."
              className="confirmation-input"
            />
            <div className="confirmation-buttons">
              <button
                className="btn-warning"
                onClick={async () => {
                  if (
                    deletePatientsConfirmationText !== "DELETE_ALL_PATIENTS"
                  ) {
                    alert(
                      "Please type the exact confirmation text: DELETE_ALL_PATIENTS"
                    );
                    return;
                  }
                  if (
                    !window.confirm(
                      "This will permanently delete all patients and their test results. Confirm?"
                    )
                  ) {
                    return;
                  }
                  setDeletePatientsLoading(true);
                  setResult(null);
                  try {
                    await ApiService.deleteAllPatients("DELETE_ALL_PATIENTS");
                    setResult({
                      type: "success",
                      message:
                        "All patients and their test results have been deleted.",
                      details:
                        "Test types and ranges are preserved. You now have a clean patient database.",
                    });
                    setDeletePatientsConfirmationText("");
                    setShowDeletePatientsConfirmation(false);
                  } catch (error) {
                    setResult({
                      type: "error",
                      message: "Failed to delete all patients",
                      details: error.message,
                    });
                  } finally {
                    setDeletePatientsLoading(false);
                  }
                }}
                disabled={
                  deletePatientsLoading ||
                  deletePatientsConfirmationText !== "DELETE_ALL_PATIENTS"
                }>
                {deletePatientsLoading
                  ? "Deleting..."
                  : "PERMANENTLY DELETE ALL PATIENTS"}
              </button>
              <button
                className="btn-cancel"
                onClick={() => {
                  setShowDeletePatientsConfirmation(false);
                  setDeletePatientsConfirmationText("");
                }}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Result Display */}
      {result && (
        <div className={`result-message ${result.type}`}>
          <h4>{result.message}</h4>
          <p>{result.details}</p>
        </div>
      )}
    </div>
  );
};

export default DatabaseManager;
