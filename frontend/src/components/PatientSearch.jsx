import React, { useState, useEffect } from "react";
import ApiService from "../services/ApiService";
import "./PatientSearch.css";

const PatientSearch = ({ onClose, onPatientSelect, onEditPatient }) => {

  // Use main edit modal from PatientList
  const handleEditPatient = (patient, e) => {
    e.stopPropagation();
    if (onEditPatient) {
      onEditPatient(patient);
      if (onClose) onClose();
    }
  };
  const [searchTerm, setSearchTerm] = useState("");
  const [patients, setPatients] = useState([]);
  const [filteredPatients, setFilteredPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchType, setSearchType] = useState("all");

  useEffect(() => {
    fetchPatients();
  }, []);

  useEffect(() => {
    filterPatients();
  }, [searchTerm, patients, searchType]);

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const data = await ApiService.getPatients();
      setPatients(data);
      setFilteredPatients(data);
    } catch (error) {
      console.error("Error fetching patients:", error);
    } finally {
      setLoading(false);
    }
  };

  const filterPatients = () => {
    if (!searchTerm.trim()) {
      setFilteredPatients(patients);
      return;
    }

    const term = searchTerm.toLowerCase().trim();

    const filtered = patients.filter((patient) => {
      // Flatten all patient fields into a single string for 'all' search
      let allFields = Object.values(patient)
        .map((v) => (v ? v.toString().toLowerCase() : ""))
        .join(" ");

      // If patient has testResults or deviceId fields, include them
      if (patient.deviceId) {
        allFields += ` ${patient.deviceId.toString().toLowerCase()}`;
      }
      if (Array.isArray(patient.testResults)) {
        allFields +=
          " " +
          patient.testResults
            .map((tr) =>
              tr && typeof tr === "object"
                ? Object.values(tr)
                    .map((v) => (v ? v.toString().toLowerCase() : ""))
                    .join(" ")
                : ""
            )
            .join(" ");
      }

      switch (searchType) {
        case "name":
          return (
            (patient.firstName || "").toLowerCase().includes(term) ||
            (patient.lastName || "").toLowerCase().includes(term) ||
            `${patient.firstName || ""} ${patient.lastName || ""}`
              .toLowerCase()
              .includes(term)
          );
        case "id":
          return (patient.patientId || "").toLowerCase().includes(term);
        case "phone":
          return (patient.phone || "").toLowerCase().includes(term);
        case "email":
          return (patient.email || "").toLowerCase().includes(term);
        case "age":
          return patient.age && patient.age.toString().includes(term);
        case "gender":
          return (patient.gender || "").toLowerCase().includes(term);
        case "deviceId":
          // Check deviceId in patient or in any testResults' testValue.deviceId
          if ((patient.deviceId || "").toLowerCase().includes(term))
            return true;
          if (Array.isArray(patient.testResults)) {
            return patient.testResults.some(
              (tr) =>
                (tr.deviceId &&
                  tr.deviceId.toString().toLowerCase().includes(term)) ||
                (tr.testValue &&
                  tr.testValue.deviceId &&
                  tr.testValue.deviceId.toString().toLowerCase().includes(term))
            );
          }
          return false;
        default: // 'all'
          return allFields.includes(term);
      }
    });

    setFilteredPatients(filtered);
  };

  const handlePatientClick = (patient) => {
    if (onPatientSelect) {
      onPatientSelect(patient);
    }
    if (onClose) {
      onClose();
    }
  };

  const highlightMatch = (text, searchTerm) => {
    if (!text || !searchTerm) return text;

    const regex = new RegExp(`(${searchTerm})`, "gi");
    const parts = text.split(regex);

    return parts.map((part, index) =>
      regex.test(part) ? (
        <mark key={index} className="search-highlight">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  const getPatientStats = () => {
    const totalPatients = patients.length;
    const patientsWithAge = patients.filter((p) => p.age).length;
    const patientsWithPhone = patients.filter((p) => p.phone).length;
    const malePatients = patients.filter((p) => p.gender === "Male").length;
    const femalePatients = patients.filter((p) => p.gender === "Female").length;

    return {
      total: totalPatients,
      withAge: patientsWithAge,
      withPhone: patientsWithPhone,
      male: malePatients,
      female: femalePatients,
    };
  };

  const stats = getPatientStats();

  return (
    <div className="patient-search-overlay">
      <div className="patient-search-modal">
        <div className="patient-search-header">
          <h3>Advanced Patient Search</h3>
          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="search-controls">
          <div className="search-input-section">
            <input
              type="text"
              placeholder="Search patients..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
              autoFocus
            />
            <div className="search-type-selector">
              <label>Search in:</label>
              <select
                value={searchType}
                onChange={(e) => setSearchType(e.target.value)}
                className="search-type-dropdown">
                <option value="all">All Fields</option>
                <option value="name">Name</option>
                <option value="id">Patient ID</option>
                <option value="phone">Phone</option>
                <option value="email">Email</option>
                <option value="age">Age</option>
                <option value="gender">Gender</option>
              </select>
            </div>
          </div>

          <div className="search-stats">
            <div className="stat-item">
              <span className="stat-number">{filteredPatients.length}</span>
              <span className="stat-label">Found</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">{stats.total}</span>
              <span className="stat-label">Total</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">{stats.male}</span>
              <span className="stat-label">Male</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">{stats.female}</span>
              <span className="stat-label">Female</span>
            </div>
          </div>
        </div>

        <div className="search-results">
          {loading ? (
            <div className="loading-message">Loading patients...</div>
          ) : filteredPatients.length === 0 ? (
            <div className="no-results">
              {searchTerm
                ? `No patients found matching "${searchTerm}"`
                : "No patients in database"}
            </div>
          ) : (
            <div className="patient-results-grid">
              {filteredPatients.map((patient) => (
                <div
                  key={patient._id}
                  className="patient-result-card"
                  onClick={() => handlePatientClick(patient)}>
                  <div className="patient-result-header">
                    <h4>
                      {highlightMatch(
                        `${patient.firstName || ""} ${
                          patient.lastName || ""
                        }`.trim() || "Unnamed Patient",
                        searchTerm
                      )}
                    </h4>
                    <span className="patient-result-id">
                      {highlightMatch(patient.patientId, searchTerm)}
                    </span>
                  </div>

                  <div className="patient-result-details">
                    <div className="detail-row">
                      <span className="detail-label">Age:</span>
                      <span className="detail-value">
                        {patient.age
                          ? highlightMatch(patient.age.toString(), searchTerm)
                          : "N/A"}
                      </span>
                    </div>

                    <div className="detail-row">
                      <span className="detail-label">Gender:</span>
                      <span className="detail-value">
                        {patient.gender
                          ? highlightMatch(patient.gender, searchTerm)
                          : "N/A"}
                      </span>
                    </div>

                    <div className="detail-row">
                      <span className="detail-label">Phone:</span>
                      <span className="detail-value">
                        {patient.phone
                          ? highlightMatch(patient.phone, searchTerm)
                          : "N/A"}
                      </span>
                    </div>

                    {patient.email && (
                      <div className="detail-row">
                        <span className="detail-label">Email:</span>
                        <span className="detail-value">
                          {highlightMatch(patient.email, searchTerm)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="patient-result-footer">
                    <span className="click-hint">Click to select</span>
                    <button
                      className="btn-secondary btn-edit-patient"
                      style={{ marginLeft: 8 }}
                      onClick={(e) => handleEditPatient(patient, e)}
                    >
                      Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="search-footer">
          <div className="search-tips">
            <strong>Search Tips:</strong>
            <span>
              Try searching by name, ID, phone number, age, or any combination
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientSearch;
