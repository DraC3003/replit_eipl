import React, { useState } from "react";
import ApiService from "../services/ApiService";
import "./PatientRegistration.css";

interface PatientRegistrationProps {
  onPatientAdded?: (newPatient: any) => void;
  onClose?: () => void;
}

const PatientRegistration: React.FC<PatientRegistrationProps> = ({ onPatientAdded, onClose }) => {
  const generatePatientCode = () => {
    return Math.floor(10000 + Math.random() * 90000); // random 5-digit code
  };

  const [formData, setFormData] = useState({
    patientId: generatePatientCode().toString(),
    firstName: "",
    lastName: "",
    age: "",
    gender: "",
    phone: "",
    email: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setError(null);
    try {
      const patientData = {
        ...formData,
        age: formData.age ? parseInt(formData.age) : undefined,
      };
      const newPatient = await ApiService.createPatient(patientData);
      setMessage("Patient registered successfully!");
      setFormData({
        patientId: generatePatientCode().toString(),
        firstName: "",
        lastName: "",
        age: "",
        gender: "",
        phone: "",
        email: "",
      });
      if (onPatientAdded) onPatientAdded(newPatient);
    } catch (err: any) {
      setError(err.message || "Failed to register patient");
    } finally {
      setLoading(false);
    }
  };

  const regenerateCode = () => {
    setFormData({ ...formData, patientId: generatePatientCode().toString() });
  };

  return (
    <div className="registration-container">
      <h2>Patient Registration</h2>
      <form className="registration-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Patient ID</label>
          <input
            type="text"
            name="patientId"
            value={formData.patientId}
            readOnly
          />
          <button type="button" onClick={regenerateCode} disabled={loading}>
            Regenerate
          </button>
        </div>
        <div className="form-group">
          <label>First Name</label>
          <input
            type="text"
            name="firstName"
            placeholder="Enter first name"
            value={formData.firstName}
            onChange={handleChange}
            required
          />
        </div>
        <div className="form-group">
          <label>Last Name</label>
          <input
            type="text"
            name="lastName"
            placeholder="Enter last name"
            value={formData.lastName}
            onChange={handleChange}
          />
        </div>
        <div className="form-group">
          <label>Age</label>
          <input
            type="number"
            name="age"
            placeholder="Enter age"
            value={formData.age}
            onChange={handleChange}
            required
            min="0"
            max="120"
          />
        </div>

        <div className="form-group">
          <label>Gender</label>
          <select
            name="gender"
            value={formData.gender}
            onChange={handleChange}
            required
          >
            <option value="">Select gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
            <option value="Child">Child</option>
            <option value="Baby">Baby</option>
          </select>
        </div>

        <div className="form-group">
          <label>Phone</label>
          <input
            type="tel"
            name="phone"
            placeholder="Enter phone number"
            value={formData.phone}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            name="email"
            placeholder="Enter email"
            value={formData.email}
            onChange={handleChange}
          />
        </div>

        {message && <div className="success-message">{message}</div>}
        {error && <div className="error-message">{error}</div>}

        <div className="form-actions">
          {onClose && (
            <button type="button" onClick={onClose} disabled={loading}>
              Cancel
            </button>
          )}
          <button type="submit" disabled={loading}>
            {loading ? "Registering..." : "Register Patient"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PatientRegistration;

// Removed duplicate and leftover JSX and export from previous implementation
