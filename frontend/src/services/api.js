/**
 * API Service Client for Elder Care FastAPI Backend
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

class ApiService {
  constructor() {
    this.token = localStorage.getItem('eldercare_token') || null;
  }

  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('eldercare_token', token);
    } else {
      localStorage.removeItem('eldercare_token');
    }
  }

  getHeaders() {
    const headers = {
      'Content-Type': 'application/json',
    };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    return headers;
  }

  async request(endpoint, options = {}) {
    const url = `${BASE_URL}${endpoint}`;
    const config = {
      ...options,
      headers: {
        ...this.getHeaders(),
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `HTTP Error ${response.status}`);
      }
      return await response.json();
    } catch (err) {
      console.error(`[API Error: ${endpoint}]`, err);
      throw err;
    }
  }

  // --- Auth ---
  async login(username, password) {
    const data = await this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    if (data.access_token) {
      this.setToken(data.access_token);
    }
    return data;
  }

  logout() {
    this.setToken(null);
  }

  async getCurrentUser() {
    return this.request('/api/auth/me');
  }

  // --- Residents ---
  async getResidents() {
    return this.request('/api/residents');
  }

  async getResident(id) {
    return this.request(`/api/residents/${id}`);
  }

  async createResident(residentData) {
    return this.request('/api/residents', {
      method: 'POST',
      body: JSON.stringify(residentData),
    });
  }

  async updateResident(residentId, residentData) {
    return this.request(`/api/residents/${residentId}`, {
      method: 'PUT',
      body: JSON.stringify(residentData),
    });
  }

  async dischargeResident(residentId) {
    return this.request(`/api/residents/${residentId}`, {
      method: 'DELETE',
    });
  }

  async getResidentCareHistory(residentId) {
    return this.request(`/api/residents/${residentId}/care-history`);
  }

  // --- Sensors & Telemetry ---
  async getLatestReadings() {
    return this.request('/api/sensors/latest');
  }

  async getResidentLatest(residentId) {
    return this.request(`/api/sensors/resident/${residentId}/latest`);
  }

  async getResidentStream(residentId, limit = 30) {
    return this.request(`/api/sensors/resident/${residentId}/stream?limit=${limit}`);
  }

  async getResidentHistory(residentId, days = 7, limit = 150) {
    return this.request(`/api/sensors/resident/${residentId}/history?days=${days}&limit=${limit}`);
  }

  // Direct sensor posting (used by frontend simulator & ESP32)
  async postSensorData(payload) {
    return this.request('/api/sensor-data', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // --- Alerts ---
  async getAlerts(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/api/alerts${query ? `?${query}` : ''}`);
  }

  async acknowledgeAlert(alertId, acknowledgedBy = 'Caregiver Staff') {
    return this.request(`/api/alerts/${alertId}/acknowledge`, {
      method: 'POST',
      body: JSON.stringify({ acknowledged_by: acknowledgedBy }),
    });
  }

  async resolveAlert(alertId, notes) {
    return this.request(`/api/alerts/${alertId}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ resolution_notes: notes }),
    });
  }

  // --- Machine Learning ---
  async getMLStatus() {
    return this.request('/api/ml/status');
  }

  async predictRisk(data) {
    return this.request('/api/ml/predict', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getMLHistory(residentId, limit = 50) {
    return this.request(`/api/ml/resident/${residentId}/history?limit=${limit}`);
  }

  async retrainML() {
    return this.request('/api/ml/retrain', {
      method: 'POST',
    });
  }

  // --- Devices ---
  async getDevices() {
    return this.request('/api/devices');
  }

  async getDeviceTelemetry(deviceId) {
    return this.request(`/api/devices/${deviceId}/telemetry-snapshot`);
  }

  // --- Reports ---
  async getReports(residentId = null) {
    const q = residentId ? `?resident_id=${residentId}` : '';
    return this.request(`/api/reports${q}`);
  }

  async generateReport(data) {
    return this.request('/api/reports/generate', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // --- Family Portal ---
  async getFamilyResidents() {
    return this.request('/api/family/residents');
  }

  async getFamilyDashboard(residentId) {
    return this.request(`/api/family/resident/${residentId}/dashboard`);
  }

  async getFamilyHistory(residentId, days = 7) {
    return this.request(`/api/family/resident/${residentId}/history?days=${days}`);
  }

  // --- Doctor Clinical Portal ---
  async getDoctorResidents() {
    return this.request('/api/doctor/residents');
  }

  async getDoctorClinicalSummary(residentId) {
    return this.request(`/api/doctor/resident/${residentId}/clinical-summary`);
  }

  async addDoctorNote(residentId, noteData) {
    return this.request(`/api/doctor/resident/${residentId}/notes`, {
      method: 'POST',
      body: JSON.stringify(noteData),
    });
  }

  async reviewAlertClinically(alertId, reviewData) {
    return this.request(`/api/doctor/alerts/${alertId}/clinical-review`, {
      method: 'POST',
      body: JSON.stringify(reviewData),
    });
  }

  // --- Admin Access Management ---
  async getAdminUsers() {
    return this.request('/api/admin/users');
  }

  async createAdminUser(userData) {
    return this.request('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async getAdminAccessLinks() {
    return this.request('/api/admin/access-links');
  }

  async linkResidentAccess(linkData) {
    return this.request('/api/admin/link-access', {
      method: 'POST',
      body: JSON.stringify(linkData),
    });
  }

  async revokeResidentAccess(linkId) {
    return this.request(`/api/admin/link-access/${linkId}`, {
      method: 'DELETE',
    });
  }

  async getAdminAuditLogs(limit = 100) {
    return this.request(`/api/admin/audit-logs?limit=${limit}`);
  }

  async addCaregiverDailyUpdate(updateData) {
    return this.request('/api/admin/caregiver-updates', {
      method: 'POST',
      body: JSON.stringify(updateData),
    });
  }

  async registerFamily(regData) {
    return this.request('/api/auth/register-family', {
      method: 'POST',
      body: JSON.stringify(regData),
    });
  }

  // --- Daily Activity Management ---
  async getResidentActivities(residentId, date = null, days = null) {
    const params = new URLSearchParams();
    if (date) params.append('activity_date', date);
    if (days) params.append('days', days);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/api/activities/resident/${residentId}${q}`);
  }

  async createActivity(activityData) {
    return this.request('/api/activities', {
      method: 'POST',
      body: JSON.stringify(activityData),
    });
  }

  async updateActivityAttendance(activityId, attendanceData) {
    return this.request(`/api/activities/${activityId}/attendance`, {
      method: 'PUT',
      body: JSON.stringify(attendanceData),
    });
  }

  // --- Medication Tracking & Administration ---
  async getMedicationSchedules(residentId) {
    return this.request(`/api/medications/resident/${residentId}/schedule`);
  }

  async createMedicationSchedule(scheduleData) {
    return this.request('/api/medications/schedule', {
      method: 'POST',
      body: JSON.stringify(scheduleData),
    });
  }

  async getMedicationAdministrations(residentId, date = null, days = null) {
    const params = new URLSearchParams();
    if (date) params.append('dose_date', date);
    if (days) params.append('days', days);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/api/medications/resident/${residentId}/administrations${q}`);
  }

  async recordMedicationAdministration(adminData) {
    return this.request('/api/medications/administrations/record', {
      method: 'POST',
      body: JSON.stringify(adminData),
    });
  }

  // --- Social Wellbeing Tracking ---
  async getSocialInteractions(residentId, days = 14) {
    return this.request(`/api/social/resident/${residentId}?days=${days}`);
  }

  async recordSocialInteraction(socialData) {
    return this.request('/api/social', {
      method: 'POST',
      body: JSON.stringify(socialData),
    });
  }

  // --- Daily Wellbeing & Mood Tracking ---
  async getDailyWellbeing(residentId, days = 14) {
    return this.request(`/api/wellbeing/resident/${residentId}?days=${days}`);
  }

  async recordDailyWellbeing(wellbeingData) {
    return this.request('/api/wellbeing', {
      method: 'POST',
      body: JSON.stringify(wellbeingData),
    });
  }

  async getCareWellbeingSummary() {
    return this.request('/api/wellbeing/analysis/summary');
  }

  async getWellbeingNotifications(residentId = null, unreviewedOnly = false) {
    const params = new URLSearchParams();
    if (residentId) params.append('resident_id', residentId);
    if (unreviewedOnly) params.append('unreviewed_only', 'true');
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/api/wellbeing/notifications${q}`);
  }

  async reviewWellbeingNotification(notificationId) {
    return this.request(`/api/wellbeing/notifications/${notificationId}/review`, {
      method: 'POST',
    });
  }

  // --- Emergency SOS ---
  async triggerEmergencySOS(sosData) {
    return this.request('/api/sos', {
      method: 'POST',
      body: JSON.stringify(sosData),
    });
  }

  async getSOSAlerts(statusFilter = null, residentId = null) {
    const params = new URLSearchParams();
    if (statusFilter) params.append('status_filter', statusFilter);
    if (residentId) params.append('resident_id', residentId);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/api/sos${q}`);
  }

  async acknowledgeSOS(sosId) {
    return this.request(`/api/sos/${sosId}/acknowledge`, {
      method: 'PUT',
    });
  }

  async resolveSOS(sosId, notes = '') {
    return this.request(`/api/sos/${sosId}/resolve`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'Resolved', resolution_notes: notes }),
    });
  }

  // --- Caregiver Shift Handover ---
  async submitShiftHandover(handoverData) {
    return this.request('/api/handovers', {
      method: 'POST',
      body: JSON.stringify(handoverData),
    });
  }

  async getShiftHandovers(shiftDate = null, residentId = null) {
    const params = new URLSearchParams();
    if (shiftDate) params.append('shift_date', shiftDate);
    if (residentId) params.append('resident_id', residentId);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/api/handovers${q}`);
  }

  async getSingleHandover(handoverId) {
    return this.request(`/api/handovers/${handoverId}`);
  }

  async acknowledgeShiftHandover(handoverId, notes = '') {
    return this.request(`/api/handovers/${handoverId}/acknowledge`, {
      method: 'PUT',
      body: JSON.stringify({ notes }),
    });
  }

  // --- Doctor Appointments ---
  async scheduleDoctorAppointment(apptData) {
    return this.request('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(apptData),
    });
  }

  async getDoctorAppointments(residentId = null, upcomingOnly = false) {
    const params = new URLSearchParams();
    if (residentId) params.append('resident_id', residentId);
    if (upcomingOnly) params.append('upcoming_only', 'true');
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/api/appointments${q}`);
  }

  async updateDoctorAppointment(appointmentId, updateData) {
    return this.request(`/api/appointments/${appointmentId}`, {
      method: 'PUT',
      body: JSON.stringify(updateData),
    });
  }

  // --- Family & Caregiver Communication ---
  async sendFamilyMessage(msgData) {
    return this.request('/api/family-messages', {
      method: 'POST',
      body: JSON.stringify(msgData),
    });
  }

  async getResidentMessages(residentId) {
    return this.request(`/api/family-messages/resident/${residentId}`);
  }

  async markMessageRead(messageId) {
    return this.request(`/api/family-messages/${messageId}/read`, {
      method: 'PUT',
    });
  }

  // --- Device Heartbeat ---
  async sendDeviceHeartbeat(deviceId, isSimulated = false) {
    return this.request(`/api/devices/${deviceId}/heartbeat?is_simulated=${isSimulated}`, {
      method: 'POST',
    });
  }
}

export const api = new ApiService();
export default api;
