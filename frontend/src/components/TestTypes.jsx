import React, { useState, useEffect } from "react";
import ApiService from "../services/ApiService";
import "./TestTypes.css";

const TestTypes = () => {
  const [testTypes, setTestTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTest, setEditingTest] = useState(null);

  // Enhanced form data to support gender-specific ranges
  const [formData, setFormData] = useState({
    testName: "",
    displayName: "",
    unit: "",
    useGenderSpecificRanges: false,

    // General ranges (fallback)
    normalMin: "",
    normalMax: "",
    criticalLow: "",
    criticalHigh: "",

    // Gender-specific ranges
    genderRanges: {
      Male: { normalMin: "", normalMax: "", criticalLow: "", criticalHigh: "" },
      Female: {
        normalMin: "",
        normalMax: "",
        criticalLow: "",
        criticalHigh: "",
      },
      Other: {
        normalMin: "",
        normalMax: "",
        criticalLow: "",
        criticalHigh: "",
      },
    },

    description: "",
  });

  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    fetchTestTypes();
  }, []);

  const fetchTestTypes = async () => {
    try {
      const data = await ApiService.getTestTypes();
      setTestTypes(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.testName.trim()) {
      errors.testName = "Test name is required";
    }

    if (formData.useGenderSpecificRanges) {
      // Validate gender-specific ranges
      const genders = ["Male", "Female", "Other"];
      let hasValidRange = false;

      genders.forEach((gender) => {
        const ranges = formData.genderRanges[gender];
        if (ranges.normalMin && ranges.normalMax) {
          hasValidRange = true;
          const min = parseFloat(ranges.normalMin);
          const max = parseFloat(ranges.normalMax);
          if (min >= max) {
            errors[
              `${gender}Range`
            ] = `${gender} normal min must be less than max`;
          }

          if (ranges.criticalLow && ranges.criticalHigh) {
            const low = parseFloat(ranges.criticalLow);
            const high = parseFloat(ranges.criticalHigh);
            if (low >= high) {
              errors[
                `${gender}Critical`
              ] = `${gender} critical low must be less than high`;
            }
          }
        }
      });

      if (!hasValidRange) {
        errors.genderRanges =
          "At least one gender must have normal ranges defined";
      }
    } else {
      // Validate general ranges
      if (formData.normalMin && formData.normalMax) {
        const min = parseFloat(formData.normalMin);
        const max = parseFloat(formData.normalMax);
        if (min >= max) {
          errors.normalRange = "Normal min must be less than normal max";
        }
      }

      if (formData.criticalLow && formData.criticalHigh) {
        const low = parseFloat(formData.criticalLow);
        const high = parseFloat(formData.criticalHigh);
        if (low >= high) {
          errors.criticalRange = "Critical low must be less than critical high";
        }
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const testData = {
      testName: formData.testName.trim(),
      displayName: formData.displayName.trim() || null,
      unit: formData.unit.trim() || null,
      useGenderSpecificRanges: formData.useGenderSpecificRanges,
      description: formData.description.trim() || null,
    };

    if (formData.useGenderSpecificRanges) {
      // Include gender-specific ranges
      testData.genderRanges = formData.genderRanges;
    } else {
      // Include general ranges
      testData.normalMin = formData.normalMin
        ? parseFloat(formData.normalMin)
        : null;
      testData.normalMax = formData.normalMax
        ? parseFloat(formData.normalMax)
        : null;
      testData.criticalLow = formData.criticalLow
        ? parseFloat(formData.criticalLow)
        : null;
      testData.criticalHigh = formData.criticalHigh
        ? parseFloat(formData.criticalHigh)
        : null;
    }

    try {
      if (editingTest) {
        await ApiService.updateTestType(editingTest._id, testData);
      } else {
        // Prevent duplicate abbreviation
        const exists = testTypes.some(
          (t) =>
            t.testName.trim().toLowerCase() ===
            formData.testName.trim().toLowerCase()
        );
        if (exists) {
          setFormErrors({
            testName:
              "A test with this abbreviation already exists. Please use Edit to update it.",
          });
          return;
        }
        await ApiService.addTestType(testData);
      }

      fetchTestTypes();
      handleCancel();
    } catch (error) {
      setError("Network error. Please try again.");
    }
  };

  const handleEdit = (testType) => {
    setEditingTest(testType);

    // Convert gender-specific ranges back to form format
    const genderRanges = {
      Male: { normalMin: "", normalMax: "", criticalLow: "", criticalHigh: "" },
      Female: {
        normalMin: "",
        normalMax: "",
        criticalLow: "",
        criticalHigh: "",
      },
      Other: {
        normalMin: "",
        normalMax: "",
        criticalLow: "",
        criticalHigh: "",
      },
    };

    if (testType.genderSpecificRanges) {
      testType.genderSpecificRanges.forEach((range) => {
        if (genderRanges[range.gender]) {
          genderRanges[range.gender] = {
            normalMin: range.normalMin || "",
            normalMax: range.normalMax || "",
            criticalLow: range.criticalLow || "",
            criticalHigh: range.criticalHigh || "",
          };
        }
      });
    }

    setFormData({
      testName: testType.testName,
      displayName: testType.displayName || "",
      unit: testType.unit || "",
      useGenderSpecificRanges: testType.useGenderSpecificRanges || false,
      normalMin: testType.normalMin || "",
      normalMax: testType.normalMax || "",
      criticalLow: testType.criticalLow || "",
      criticalHigh: testType.criticalHigh || "",
      genderRanges: genderRanges,
      description: testType.description || "",
    });
    setShowAddForm(true);
  };

  const handleDelete = async (testType) => {
    if (
      !window.confirm(
        `Are you sure you want to delete "${testType.testName}"? This will also delete all associated test results.`
      )
    ) {
      return;
    }

    try {
      await ApiService.deleteTestType(testType._id);
      fetchTestTypes();
    } catch (error) {
      setError(error.message || "Failed to delete test type");
    }
  };

  const handleCancel = () => {
    setShowAddForm(false);
    setEditingTest(null);
    setFormData({
      testName: "",
      unit: "",
      useGenderSpecificRanges: false,
      normalMin: "",
      normalMax: "",
      criticalLow: "",
      criticalHigh: "",
      genderRanges: {
        Male: {
          normalMin: "",
          normalMax: "",
          criticalLow: "",
          criticalHigh: "",
        },
        Female: {
          normalMin: "",
          normalMax: "",
          criticalLow: "",
          criticalHigh: "",
        },
        Other: {
          normalMin: "",
          normalMax: "",
          criticalLow: "",
          criticalHigh: "",
        },
      },
      description: "",
    });
    setFormErrors({});
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (formErrors[name]) {
      setFormErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleGenderRangeChange = (gender, field, value) => {
    setFormData((prev) => ({
      ...prev,
      genderRanges: {
        ...prev.genderRanges,
        [gender]: {
          ...prev.genderRanges[gender],
          [field]: value,
        },
      },
    }));
  };

  const getStatusBadge = (testType) => {
    if (testType.useGenderSpecificRanges) {
      const hasCompleteRanges = testType.genderSpecificRanges?.some(
        (range) =>
          range.normalMin !== null &&
          range.normalMax !== null &&
          range.criticalLow !== null &&
          range.criticalHigh !== null
      );
      const hasPartialRanges = testType.genderSpecificRanges?.some(
        (range) => range.normalMin !== null && range.normalMax !== null
      );

      if (hasCompleteRanges) {
        return (
          <span className="status-badge complete">
            Gender-Specific Complete
          </span>
        );
      } else if (hasPartialRanges) {
        return (
          <span className="status-badge partial">Gender-Specific Partial</span>
        );
      } else {
        return (
          <span className="status-badge incomplete">
            Gender-Specific Needs Setup
          </span>
        );
      }
    } else {
      const hasNormalRange =
        testType.normalMin !== null && testType.normalMax !== null;
      const hasCriticalRange =
        testType.criticalLow !== null && testType.criticalHigh !== null;

      if (hasNormalRange && hasCriticalRange) {
        return <span className="status-badge complete">Complete</span>;
      } else if (hasNormalRange) {
        return <span className="status-badge partial">Partial</span>;
      } else {
        return <span className="status-badge incomplete">Needs Setup</span>;
      }
    }
  };

  if (loading) return <div className="loading">Loading test types...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div className="test-types">
      <div className="test-types-header">
        <h2>Test Types</h2>
        <button className="btn-add-test" onClick={() => setShowAddForm(true)}>
          Add New Test Type
        </button>
      </div>

      <p className="instructions">
        Configure normal and critical ranges for your medical tests.
      </p>

      <div className="test-types-grid">
        {testTypes.map((testType) => (
          <div key={testType._id} className="test-type-card">
            <div className="test-type-header">
              <h3>{testType.testName}</h3>
              {getStatusBadge(testType)}
            </div>

            <div className="test-type-details">
              <div className="detail-row">
                <span className="label">Unit:</span>
                <span className="value">
                  {testType.unit || "Not specified"}
                </span>
              </div>

              {testType.useGenderSpecificRanges ? (
                // Display gender-specific ranges
                <div className="gender-ranges-display">
                  <div className="detail-row">
                    <span className="label">Range Type:</span>
                    <span className="value">Gender-Specific</span>
                  </div>
                  {testType.genderSpecificRanges?.map((range) => (
                    <div key={range.gender} className="gender-range-item">
                      <strong>{range.gender}:</strong>
                      <div className="range-details">
                        {range.normalMin !== null &&
                          range.normalMax !== null && (
                            <span className="range-green">
                              Normal: {range.normalMin} - {range.normalMax}
                            </span>
                          )}
                        {range.criticalLow !== null &&
                          range.criticalHigh !== null && (
                            <span className="range-red">
                              Critical: &lt;{range.criticalLow} or &gt;
                              {range.criticalHigh}
                            </span>
                          )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                // Display general ranges
                <>
                  {testType.normalMin !== null &&
                    testType.normalMax !== null && (
                      <div className="detail-row normal-range">
                        <span className="label">Normal Range:</span>
                        <span className="value range-green">
                          {testType.normalMin} - {testType.normalMax}
                        </span>
                      </div>
                    )}

                  {testType.criticalLow !== null &&
                    testType.criticalHigh !== null && (
                      <div className="detail-row critical-range">
                        <span className="label">Critical Range:</span>
                        <span className="value range-red">
                          &lt;{testType.criticalLow} or &gt;
                          {testType.criticalHigh}
                        </span>
                      </div>
                    )}
                </>
              )}

              {testType.description && (
                <div className="detail-row">
                  <span className="label">Description:</span>
                  <span className="value">{testType.description}</span>
                </div>
              )}
            </div>

            <div className="test-type-actions">
              <button className="btn-edit" onClick={() => handleEdit(testType)}>
                Edit
              </button>
              <button
                className="btn-delete"
                onClick={() => handleDelete(testType)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {testTypes.length === 0 && (
        <div className="no-test-types">
          <p>
            No test types configured yet. Add your first test type to get
            started!
          </p>
        </div>
      )}

      {/* Enhanced Add/Edit Form Modal */}
      {showAddForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editingTest ? "Edit Test Type" : "Add New Test Type"}</h3>
              <button className="close-button" onClick={handleCancel}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="test-type-form">
              <div className="form-group">
                <label htmlFor="testName">Test Name *</label>
                <input
                  type="text"
                  id="testName"
                  name="testName"
                  value={formData.testName}
                  onChange={handleChange}
                  placeholder="e.g., Hemoglobin"
                  className={formErrors.testName ? "error" : ""}
                />
                {formErrors.testName && (
                  <span className="error-message">{formErrors.testName}</span>
                )}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="unit">Unit</label>
                  <input
                    type="text"
                    id="unit"
                    name="unit"
                    value={formData.unit}
                    onChange={handleChange}
                    placeholder="e.g., g/dL, mg/dL"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="displayName">
                    Full Name (for PDF, optional)
                  </label>
                  <input
                    type="text"
                    id="displayName"
                    name="displayName"
                    value={formData.displayName}
                    onChange={handleChange}
                    placeholder="e.g., Calcium, Hemoglobin"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="description">Description</label>
                  <input
                    type="text"
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Brief description"
                  />
                </div>
              </div>

              {/* Gender-Specific Range Toggle */}
              <div className="form-section">
                <div className="form-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={formData.useGenderSpecificRanges}
                      onChange={(e) => {
                        setFormData((prev) => ({
                          ...prev,
                          useGenderSpecificRanges: e.target.checked,
                        }));
                      }}
                    />
                    Use Gender-Specific Ranges (e.g., Hemoglobin: Male 13-17,
                    Female 12-15)
                  </label>
                </div>
              </div>

              {formData.useGenderSpecificRanges ? (
                // Gender-specific range inputs
                <div className="gender-ranges">
                  <h4>Gender-Specific Ranges</h4>

                  {["Male", "Female", "Other"].map((gender) => (
                    <div key={gender} className="gender-range-section">
                      <h5>{gender} Ranges</h5>

                      <div className="form-row">
                        <div className="form-group">
                          <label>Normal Min</label>
                          <input
                            type="number"
                            step="0.01"
                            value={formData.genderRanges[gender].normalMin}
                            onChange={(e) =>
                              handleGenderRangeChange(
                                gender,
                                "normalMin",
                                e.target.value
                              )
                            }
                            placeholder={
                              gender === "Male"
                                ? "13"
                                : gender === "Female"
                                ? "12"
                                : ""
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Normal Max</label>
                          <input
                            type="number"
                            step="0.01"
                            value={formData.genderRanges[gender].normalMax}
                            onChange={(e) =>
                              handleGenderRangeChange(
                                gender,
                                "normalMax",
                                e.target.value
                              )
                            }
                            placeholder={
                              gender === "Male"
                                ? "17"
                                : gender === "Female"
                                ? "15"
                                : ""
                            }
                          />
                        </div>
                      </div>

                      <div className="form-row">
                        <div className="form-group">
                          <label>Critical Low</label>
                          <input
                            type="number"
                            step="0.01"
                            value={formData.genderRanges[gender].criticalLow}
                            onChange={(e) =>
                              handleGenderRangeChange(
                                gender,
                                "criticalLow",
                                e.target.value
                              )
                            }
                            placeholder={
                              gender === "Male"
                                ? "8"
                                : gender === "Female"
                                ? "7"
                                : ""
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Critical High</label>
                          <input
                            type="number"
                            step="0.01"
                            value={formData.genderRanges[gender].criticalHigh}
                            onChange={(e) =>
                              handleGenderRangeChange(
                                gender,
                                "criticalHigh",
                                e.target.value
                              )
                            }
                            placeholder={
                              gender === "Male"
                                ? "20"
                                : gender === "Female"
                                ? "18"
                                : ""
                            }
                          />
                        </div>
                      </div>

                      {formErrors[`${gender}Range`] && (
                        <span className="error-message">
                          {formErrors[`${gender}Range`]}
                        </span>
                      )}
                      {formErrors[`${gender}Critical`] && (
                        <span className="error-message">
                          {formErrors[`${gender}Critical`]}
                        </span>
                      )}
                    </div>
                  ))}

                  {formErrors.genderRanges && (
                    <span className="error-message">
                      {formErrors.genderRanges}
                    </span>
                  )}
                </div>
              ) : (
                // Original single range inputs
                <>
                  <div className="form-section">
                    <h4>Normal Range (for green status)</h4>
                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="normalMin">Minimum</label>
                        <input
                          type="number"
                          step="0.01"
                          id="normalMin"
                          name="normalMin"
                          value={formData.normalMin}
                          onChange={handleChange}
                          placeholder="e.g., 70"
                        />
                      </div>

                      <div className="form-group">
                        <label htmlFor="normalMax">Maximum</label>
                        <input
                          type="number"
                          step="0.01"
                          id="normalMax"
                          name="normalMax"
                          value={formData.normalMax}
                          onChange={handleChange}
                          placeholder="e.g., 100"
                        />
                      </div>
                    </div>
                    {formErrors.normalRange && (
                      <span className="error-message">
                        {formErrors.normalRange}
                      </span>
                    )}
                  </div>

                  <div className="form-section">
                    <h4>Critical Range (for red alerts)</h4>
                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="criticalLow">Critical Low</label>
                        <input
                          type="number"
                          step="0.01"
                          id="criticalLow"
                          name="criticalLow"
                          value={formData.criticalLow}
                          onChange={handleChange}
                          placeholder="e.g., 50"
                        />
                      </div>

                      <div className="form-group">
                        <label htmlFor="criticalHigh">Critical High</label>
                        <input
                          type="number"
                          step="0.01"
                          id="criticalHigh"
                          name="criticalHigh"
                          value={formData.criticalHigh}
                          onChange={handleChange}
                          placeholder="e.g., 400"
                        />
                      </div>
                    </div>
                    {formErrors.criticalRange && (
                      <span className="error-message">
                        {formErrors.criticalRange}
                      </span>
                    )}
                  </div>
                </>
              )}

              <div className="form-actions">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="btn-cancel">
                  Cancel
                </button>
                <button type="submit" className="btn-submit">
                  {editingTest ? "Update Test Type" : "Add Test Type"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TestTypes;
