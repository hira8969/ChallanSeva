import api from './api'

export const vehicleService = {
  // Legacy / existing service-specific routes (preserved)
  lookupVehicleInfo: (payload) => api.post('/vehicle-services/vehicle-info', payload).then((r) => r.data),
  lookupRcDetails: (payload) => api.post('/vehicle-services/rc-details', payload).then((r) => r.data),
  verifyTaxReceipt: (payload) => api.post('/vehicle-services/tax-receipt', payload).then((r) => r.data),
  lookupInsurance: (payload) => api.post('/vehicle-services/insurance', payload).then((r) => r.data),
  lookupPuc: (payload) => api.post('/vehicle-services/puc', payload).then((r) => r.data),
  lookupFitness: (payload) => api.post('/vehicle-services/fitness', payload).then((r) => r.data),
  lookupDrivingLicence: (payload) => api.post('/vehicle-services/driving-licence', payload).then((r) => r.data),
  lookupVehicleHistory: (payload) => api.post('/vehicle-services/vehicle-history', payload).then((r) => r.data),
  lookupFastag: (payload) => api.post('/vehicle-services/fastag', payload).then((r) => r.data),
  searchRto: (params) => api.get('/vehicle-services/rto', { params }).then((r) => r.data),
  getSearchHistory: () => api.get('/vehicle-services/history').then((r) => r.data),
  getChallanPaymentChannel: (payload) => api.post('/challans/payment-channel', payload).then((r) => r.data),

  // Universal Vehicle Lookup & Challan Intelligence routes
  requestLookupOtp: (payload) => api.post('/vehicle/otp/request', payload).then((r) => r.data),
  verifyLookupOtp: (payload) => api.post('/vehicle/otp/verify', payload).then((r) => r.data),
  verifyFirebaseLookupOtp: (payload) => api.post('/vehicle/otp/firebase-verify', payload).then((r) => r.data),
  lookupUniversalVehicle: (payload) => api.post('/vehicle/lookup', payload).then((r) => r.data),
  getVehicleSnapshot: (reg) => api.get(`/vehicle/${encodeURIComponent(reg)}`).then((r) => r.data),
  checkVehicleChallans: (reg, payload) => api.post(`/vehicle/${encodeURIComponent(reg)}/challans`, payload).then((r) => r.data),
  checkVehicleInsurance: (reg, payload) => api.post(`/vehicle/${encodeURIComponent(reg)}/insurance`, payload).then((r) => r.data),
  checkVehiclePuc: (reg, payload) => api.post(`/vehicle/${encodeURIComponent(reg)}/puc`, payload).then((r) => r.data),
  checkVehicleFitness: (reg, payload) => api.post(`/vehicle/${encodeURIComponent(reg)}/fitness`, payload).then((r) => r.data),
  checkVehicleTax: (reg, payload) => api.post(`/vehicle/${encodeURIComponent(reg)}/tax`, payload).then((r) => r.data),
  checkVehicleFastag: (reg, payload) => api.post(`/vehicle/${encodeURIComponent(reg)}/fastag`, payload).then((r) => r.data),
  getVehicleReport: (reg) => api.get(`/vehicle/${encodeURIComponent(reg)}/report`).then((r) => r.data),
  getVehicleReportPdfUrl: (reg) => `${api.defaults.baseURL || '/api'}/vehicle/${encodeURIComponent(reg)}/report?format=pdf`,
}
