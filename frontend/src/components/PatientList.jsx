import React, { useState, useEffect } from "react";
import TestResults from "./TestResults";
import PatientRegistration from "./PatientRegistration";
import AddTestResult from "./AddTestResult";
import PatientSearch from "./PatientSearch";
import ApiService from "../services/ApiService";
import "./PatientList.css";

const PatientList = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAddTestResult, setShowAddTestResult] = useState(false);
  const [selectedPatientForTest, setSelectedPatientForTest] = useState(null);
  const [showPatientSearch, setShowPatientSearch] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8; // Number of patients per page

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editPatientData, setEditPatientData] = useState(null);
  const [editError, setEditError] = useState(null);
  const [editLoading, setEditLoading] = useState(false);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      const data = await ApiService.getPatients();
      setPatients(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewTests = (patient) => {
    setSelectedPatient(patient);
  };

  const closeTestResults = () => {
    setSelectedPatient(null);
  };

  const handleAddPatient = () => {
    setShowAddForm(true);
  };

  const handleCloseAddForm = () => {
    setShowAddForm(false);
  };

  const handlePatientAdded = (newPatient) => {
    setPatients((prev) => [...prev, newPatient]);
    setCurrentPage(Math.ceil((patients.length + 1) / pageSize)); // Go to last page
  };

  const handleAddTestResult = (patient = null) => {
    setSelectedPatientForTest(patient);
    setShowAddTestResult(true);
  };

  // Edit patient handlers
  const handleEditPatient = (patient) => {
    setEditPatientData(patient);
    setShowEditModal(true);
    setEditError(null);
  };

  const handleCloseEditModal = () => {
    setShowEditModal(false);
    setEditPatientData(null);
    setEditError(null);
  };

  const handleEditInputChange = (e) => {
    const { name, value } = e.target;
    setEditPatientData((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditLoading(true);
    setEditError(null);
    try {
      const updated = await ApiService.updatePatient(
        editPatientData.patientId,
        editPatientData
      );
      setPatients((prev) =>
        prev.map((p) => (p.patientId === updated.patientId ? updated : p))
      );
      handleCloseEditModal();
    } catch (err) {
      setEditError(err.message);
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeletePatient = async () => {
    if (!window.confirm("Delete?")) return;
    setEditLoading(true);
    setEditError(null);
    try {
      await ApiService.deletePatient(editPatientData.patientId);
      setPatients((prev) =>
        prev.filter((p) => p.patientId !== editPatientData.patientId)
      );
      handleCloseEditModal();
    } catch (err) {
      setEditError(err.message);
    } finally {
      setEditLoading(false);
    }
  };

  const handleCloseAddTestResult = () => {
    setShowAddTestResult(false);
    setSelectedPatientForTest(null);
  };

  const handleTestResultAdded = (newTestResult) => {
    fetchPatients();
  };

  const handleSearchPatient = () => {
    setShowPatientSearch(true);
  };

  const handleClosePatientSearch = () => {
    setShowPatientSearch(false);
  };

  const handlePatientSelect = (patient) => {
    setShowPatientSearch(false);
    setSelectedPatient(patient);
  };

  if (loading) return <div className="loading">Loading patients...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div className="patient-list">
      <div className="patient-list-header">
        <h2>Medical System</h2>
        <div className="header-buttons">
          <button className="btn-search-patient" onClick={handleSearchPatient}>
            Search Patients
          </button>
          <button
            className="btn-add-test-result"
            onClick={() => handleAddTestResult()}>
            Add Test Result
          </button>
          <button className="btn-add-patient" onClick={handleAddPatient}>
            Add New Patient
          </button>
        </div>
      </div>

      <h3>Patient Directory ({patients.length} patients)</h3>

      {/* Pagination logic */}
      {(() => {
        const totalPages = Math.ceil(patients.length / pageSize);
        const paginatedPatients = patients.slice(
          (currentPage - 1) * pageSize,
          currentPage * pageSize
        );
        return (
          <>
            <div className="patient-grid">
              {paginatedPatients.map((patient) => (
                <div key={patient._id} className="patient-card">
                  <div className="patient-header">
                    <h4>
                      {patient.firstName} {patient.lastName}
                    </h4>
                    <span className="patient-id">ID: {patient.patientId}</span>
                  </div>
                  <div className="patient-details">
                    <div className="detail-item">
                      <span className="label">Age:</span>
                      <span className="value">
                        {patient.age || "Not specified"} years
                      </span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Gender:</span>
                      <span className="value">
                        {patient.gender || "Not specified"}
                      </span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Phone:</span>
                      <span className="value">
                        {patient.phone || "Not provided"}
                      </span>
                    </div>
                    <div className="detail-item">
                      <span className="label">Email:</span>
                      <span className="value">
                        {patient.email || "Not provided"}
                      </span>
                    </div>
                  </div>
                  <div className="patient-actions">
                    <button
                      className="btn-primary"
                      onClick={() => handleViewTests(patient)}>
                      View Tests
                    </button>
                    <button
                      className="btn-test-result"
                      onClick={() => handleAddTestResult(patient)}>
                      Add Test
                    </button>
                    <button
                      className="btn-secondary"
                      onClick={() => handleEditPatient(patient)}>
                      Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={currentPage === 1}>
                  Previous
                </button>
                <span className="pagination-page-info">
                  Page
                  <input
                    type="number"
                    min={1}
                    max={totalPages}
                    value={currentPage}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (val >= 1 && val <= totalPages) setCurrentPage(val);
                    }}
                    className="pagination-input"
                  />
                  of {totalPages}
                </span>
                <button
                  className="pagination-btn"
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage === totalPages}>
                  Next
                </button>
              </div>
            )}
          </>
        );
      })()}

      {patients.length === 0 && (
        <div className="no-patients">
          <p>No patients found. Click "Add New Patient" to get started!</p>
        </div>
      )}

      {/* Patient Search Modal */}
      {showPatientSearch && (
        <PatientSearch
          onClose={handleClosePatientSearch}
          onPatientSelect={handlePatientSelect}
          onEditPatient={handleEditPatient}
        />
      )}

      {/* Edit Patient Modal (styled like AddPatientForm) */}
      {showEditModal && editPatientData && (
        <div className="add-patient-overlay">
          <div className="add-patient-modal">
            <div className="add-patient-header">
              <h3>Edit Patient</h3>
              <button
                className="close-button"
                onClick={handleCloseEditModal}
                disabled={editLoading}>
                ✕
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="add-patient-form">
              {editError && (
                <div className="error-message general-error">{editError}</div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="edit-patientId">Patient ID *</label>
                  <input
                    type="text"
                    id="edit-patientId"
                    name="patientId"
                    value={editPatientData.patientId}
                    disabled
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="edit-firstName">First Name *</label>
                  <input
                    type="text"
                    id="edit-firstName"
                    name="firstName"
                    value={editPatientData.firstName || ""}
                    onChange={handleEditInputChange}
                    required
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="edit-lastName">Last Name</label>
                  <input
                    type="text"
                    id="edit-lastName"
                    name="lastName"
                    value={editPatientData.lastName || ""}
                    onChange={handleEditInputChange}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="edit-age">Age</label>
                  <input
                    type="number"
                    id="edit-age"
                    name="age"
                    value={editPatientData.age || ""}
                    onChange={handleEditInputChange}
                    min="0"
                    max="150"
                    step="any"
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="edit-gender">Gender</label>
                  <select
                    id="edit-gender"
                    name="gender"
                    value={editPatientData.gender || ""}
                    onChange={handleEditInputChange}>
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                    <option value="Child">Child</option>
                    <option value="Baby">Baby</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="edit-phone">Phone Number</label>
                  <input
                    type="tel"
                    id="edit-phone"
                    name="phone"
                    value={editPatientData.phone || ""}
                    onChange={handleEditInputChange}
                  />
                </div>
              </div>
              <div className="form-group full-width">
                <label htmlFor="edit-email">Email Address</label>
                <input
                  type="email"
                  id="edit-email"
                  name="email"
                  value={editPatientData.email || ""}
                  onChange={handleEditInputChange}
                />
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  onClick={handleCloseEditModal}
                  className="btn-cancel"
                  disabled={editLoading}>
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeletePatient}
                  className="btn-danger"
                  disabled={editLoading}>
                  Delete
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="btn-submit">
                  {editLoading ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Test Results Modal */}
      {selectedPatient && (
        <TestResults
          patientId={selectedPatient.patientId}
          patientName={`${selectedPatient.firstName} ${selectedPatient.lastName}`}
          patientGender={selectedPatient.gender}
          onClose={closeTestResults}
        />
      )}

      {/* Add Patient Form (now using PatientRegistration) */}
      {showAddForm && (
        <div className="add-patient-overlay">
          <div className="add-patient-modal">
            <div className="add-patient-header">
              <h3>Add New Patient</h3>
              <button className="close-button" onClick={handleCloseAddForm}>
                ✕
              </button>
            </div>
            <PatientRegistration
              onClose={handleCloseAddForm}
              onPatientAdded={handlePatientAdded}
            />
          </div>
        </div>
      )}

      {/* Add Test Result Form */}
      {showAddTestResult && (
        <AddTestResult
          onClose={handleCloseAddTestResult}
          onTestResultAdded={handleTestResultAdded}
          selectedPatient={selectedPatientForTest}
        />
      )}
    </div>
  );
};

export default PatientList;
