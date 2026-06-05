import apiClient from './axios'

export async function scanUpload(file) {
  const form = new FormData()
  form.append('file', file)
  const { data } = await apiClient.post('/upload/scan', form)
  return data
}

export async function simplifyReport(text, name = "Medical Report") {
  const { data } = await apiClient.post('/report/simplify', { text, name })
  return data
}

export async function advancedAnalysis(text, name = "Advanced Analysis") {
  const { data } = await apiClient.post('/advanced/analyze', { text, name })
  return data
}

export async function getReportsList(params = {}) {
  const { data } = await apiClient.get('/report/list', { params })
  return data.reports || []
}

export async function getReportDetail(id) {
  const { data } = await apiClient.get(`/report/${id}`)
  return data
}

export async function toggleReportFavorite(id) {
  const { data } = await apiClient.post(`/report/${id}/favorite`)
  return data
}

export async function deleteReport(id) {
  const { data } = await apiClient.delete(`/report/${id}`)
  return data
}

export async function parsePrescription(text, name = "Prescription Plan") {
  const { data } = await apiClient.post('/prescription/parse', { text, name })
  return data
}

export async function getPrescriptionsList() {
  const { data } = await apiClient.get('/prescription/list')
  return data
}

export async function deletePrescription(id) {
  const { data } = await apiClient.delete(`/prescription/${id}`)
  return data
}

export async function checkInteractions(medicines) {
  const { data } = await apiClient.post('/interactions/check', { medicines })
  return data
}

export async function chatGuidance(message, context = {}) {
  const { data } = await apiClient.post('/chat/guidance', { message, context })
  return data
}

export async function symptomCheck(symptoms) {
  const { data } = await apiClient.post('/ai/symptom-check', { symptoms })
  return data
}

export async function voiceExplain(text) {
  const { data } = await apiClient.post('/ai/voice-explain', { text })
  return data
}

export async function getNearbyPharmacies(medicine = '') {
  const { data } = await apiClient.get('/ai/pharmacies', { params: { medicine } })
  return data
}

export async function getNearbyMedicalFacilities() {
  const { data } = await apiClient.get('/ai/medical-facilities')
  return data
}

export async function getHealthAnalytics() {
  const { data } = await apiClient.get('/health/analytics')
  return data
}

export async function getAdminStats() {
  const { data } = await apiClient.get('/admin/stats')
  return data
}

// Notifications
export async function getNotifications() {
  const { data } = await apiClient.get('/notifications')
  return data
}

export async function markAllNotificationsRead() {
  const { data } = await apiClient.post('/notifications/read-all')
  return data
}

export async function markNotificationRead(id) {
  const { data } = await apiClient.post(`/notifications/${id}/read`)
  return data
}

export async function scheduleNotification({ title, message, type, sendEmail }) {
  const { data } = await apiClient.post('/notifications/schedule', { title, message, type, send_email: sendEmail })
  return data
}

// Reminders & Adherence Tracker
export async function getReminders() {
  const { data } = await apiClient.get('/reminders')
  return data
}

export async function createReminder(reminderData) {
  const { data } = await apiClient.post('/reminders', {
    medicine_name: reminderData.medicineName,
    dosage: reminderData.dosage,
    frequency: reminderData.frequency,
    time_slots: reminderData.timeSlots,
    end_date_days: reminderData.endDateDays || 30
  })
  return data
}

export async function deleteReminder(id) {
  const { data } = await apiClient.delete(`/reminders/${id}`)
  return data
}

export async function getDoseTracker(dateStr) {
  const { data } = await apiClient.get('/reminders/tracker', { params: { date_str: dateStr } })
  return data.doses || []
}

export async function updateDoseStatus(id, status) {
  const { data } = await apiClient.post(`/reminders/tracker/${id}/status`, { status })
  return data
}
