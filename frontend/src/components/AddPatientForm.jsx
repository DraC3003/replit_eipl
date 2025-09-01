import React, { useState } from "react";
import ApiService from "../services/ApiService";
import "./AddPatientForm.css";

const AddPatientForm = ({ onClose, onPatientAdded }) => {
  const [formData, setFormData] = useState({
    patientId: "",
    firstName: "",
    lastName: "",
    age: "",
    gender: "",
    phone: "",
    email: "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};

    if (!formData.patientId.trim()) {
      newErrors.patientId = "Patient ID is required";
    }

    if (!formData.firstName.trim()) {
      newErrors.firstName = "First name is required";
    }

    if (
      formData.age &&
      (isNaN(formData.age) || formData.age < 0 || formData.age > 150)
    ) {
      newErrors.age = "Age must be a valid number between 0 and 150";
    }

    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      // Prepare data for API
      const patientData = {
        patientId: formData.patientId.trim(),
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
  age: formData.age ? parseFloat(formData.age) : null,
        gender: formData.gender || null,
        phone: formData.phone.trim() || null,
        email: formData.email.trim() || null,
      };

      const newPatient = await ApiService.addPatient(patientData);
      onPatientAdded(newPatient);
      onClose();
    } catch (error) {
      if (error.message.includes("Patient ID already exists")) {
        setErrors({ patientId: "This Patient ID already exists" });
      } else {
        setErrors({
          general: error.message || "Failed to add patient. Please try again.",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  return (
    <div className="add-patient-overlay">
      <div className="add-patient-modal">
        <div className="add-patient-header">
          <h3>Add New Patient</h3>
          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="add-patient-form">
          {errors.general && (
            <div className="error-message general-error">{errors.general}</div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="patientId">Patient ID *</label>
              <input
                type="text"
                id="patientId"
                name="patientId"
                value={formData.patientId}
                onChange={handleChange}
                placeholder="e.g., P005"
                className={errors.patientId ? "error" : ""}
              />
              {errors.patientId && (
                <span className="error-message">{errors.patientId}</span>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="firstName">First Name *</label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                placeholder="First name"
                className={errors.firstName ? "error" : ""}
              />
              {errors.firstName && (
                <span className="error-message">{errors.firstName}</span>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="lastName">Last Name</label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                placeholder="Last name"
              />
            </div>

            <div className="form-group">
              <label htmlFor="age">Age</label>
              <input
                type="number"
                id="age"
                name="age"
                value={formData.age}
                onChange={handleChange}
                placeholder="Age in years"
                min="0"
                max="150"
                step="any"
                className={errors.age ? "error" : ""}
              />
              {errors.age && (
                <span className="error-message">{errors.age}</span>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="gender">Gender</label>
              <select
                id="gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}>
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Child">Child</option>
                <option value="Baby">Baby</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="phone">Phone Number</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91-9876543214"
              />
            </div>
          </div>

          <div className="form-group full-width">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="patient@email.com"
              className={errors.email ? "error" : ""}
            />
            {errors.email && (
              <span className="error-message">{errors.email}</span>
            )}
          </div>

          <div className="form-actions">
            <button type="button" onClick={onClose} className="btn-cancel">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-submit">
              {loading ? "Adding Patient..." : "Add Patient"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddPatientForm;
