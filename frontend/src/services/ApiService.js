// API service with authentication
// API service with authentication
const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:3001/api";

class ApiService {
  // Google Drive CSV fetch via backend proxy
  static async fetchGoogleDriveCsv(url) {
    const response = await fetch(`${API_BASE_URL}/csv/fetch-google-drive`, {
      method: "POST",
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ url }),
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || "Failed to fetch Google Drive CSV");
    }
    return response.text(); // Return raw CSV text
  }
  static getAuthHeaders() {
    const token = localStorage.getItem("authToken");
    return {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  static async handleResponse(response) {
    if (response.status === 401) {
      // Token expired or invalid
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
      window.location.reload(); // This will show login screen
      throw new Error("Authentication required");
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error || `HTTP error! status: ${response.status}`
      );
    }

    return response.json();
  }

  // Patient API calls
  static async getPatients() {
    const response = await fetch(`${API_BASE_URL}/patients`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse(response);
  }

  static async addPatient(patientData) {
    const response = await fetch(`${API_BASE_URL}/patients`, {
      method: "POST",
      headers: this.getAuthHeaders(),
      body: JSON.stringify(patientData),
    });
    return this.handleResponse(response);
  }

  // Alias for clarity in React code
  static async createPatient(patientData) {
    return this.addPatient(patientData);
  }

  static async getPatient(patientId) {
    const response = await fetch(`${API_BASE_URL}/patients/${patientId}`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse(response);
  }

  static async updatePatient(patientId, patientData) {
    const response = await fetch(`${API_BASE_URL}/patients/${patientId}`, {
      method: "PUT",
      headers: this.getAuthHeaders(),
      body: JSON.stringify(patientData),
    });
    return this.handleResponse(response);
  }

  static async deletePatient(patientId) {
    const response = await fetch(`${API_BASE_URL}/patients/${patientId}`, {
      method: "DELETE",
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse(response);
  }

  // Test Types API calls
  static async getTestTypes() {
    const response = await fetch(`${API_BASE_URL}/test-types`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse(response);
  }

  static async addTestType(testTypeData) {
    const response = await fetch(`${API_BASE_URL}/test-types`, {
      method: "POST",
      headers: this.getAuthHeaders(),
      body: JSON.stringify(testTypeData),
    });
    return this.handleResponse(response);
  }

  static async updateTestType(id, testTypeData) {
    const response = await fetch(`${API_BASE_URL}/test-types/${id}`, {
      method: "PUT",
      headers: this.getAuthHeaders(),
      body: JSON.stringify(testTypeData),
    });
    return this.handleResponse(response);
  }

  static async deleteTestType(id) {
    const response = await fetch(`${API_BASE_URL}/test-types/${id}`, {
      method: "DELETE",
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse(response);
  }

  // Test Results API calls
  static async getTestResults(patientId = null) {
    const url = patientId
      ? `${API_BASE_URL}/test-results?patientId=${patientId}`
      : `${API_BASE_URL}/test-results`;

    const response = await fetch(url, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse(response);
  }

  static async addTestResult(testResultData) {
    const response = await fetch(`${API_BASE_URL}/test-results`, {
      method: "POST",
      headers: this.getAuthHeaders(),
      body: JSON.stringify(testResultData),
    });
    return this.handleResponse(response);
  }

  // CSV API calls
  static async previewCSV(formData) {
    const token = localStorage.getItem("authToken");
    const response = await fetch(`${API_BASE_URL}/csv/preview`, {
      method: "POST",
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: formData,
    });
    return this.handleResponse(response);
  }

  static async importCSV(formData) {
    const token = localStorage.getItem("authToken");
    const response = await fetch(`${API_BASE_URL}/csv/import`, {
      method: "POST",
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: formData,
    });
    return this.handleResponse(response);
  }

  // Reports API calls
  static async getExcelReport() {
    const response = await fetch(`${API_BASE_URL}/reports/excel`, {
      headers: this.getAuthHeaders(),
    });
    return this.handleResponse(response);
  }

  // Admin API calls
  static async wipeDatabase(confirmation) {
    const response = await fetch(`${API_BASE_URL}/admin/wipe-database`, {
      method: "POST",
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ confirmation }),
    });
    return this.handleResponse(response);
  }

  // Delete all patients only (keep test types and ranges)
  static async deleteAllPatients(confirmation) {
    const response = await fetch(`${API_BASE_URL}/admin/delete-all-patients`, {
      method: "POST",
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ confirmation }),
    });
    return this.handleResponse(response);
  }

  static async resetWithSampleData() {
    const response = await fetch(
      `${API_BASE_URL}/admin/reset-with-sample-data`,
      {
        method: "POST",
        headers: this.getAuthHeaders(),
      }
    );
    return this.handleResponse(response);
  }
}

export default ApiService;
