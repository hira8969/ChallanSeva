import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  brand: 'CHALAN SEVA.org',
  tagline: 'Your Vehicle. Your Information. One Platform.',
  isGovernmentSite: false,
  supportEmail: '',
  supportPhone: '',
  whatsappNumber: '',
  challanLookupEnabled: false,
  vehicleLookupEnabled: false,
  apiSetuTaxEnabled: false,
  insuranceLookupEnabled: false,
  pucLookupEnabled: false,
  fitnessLookupEnabled: false,
  dlLookupEnabled: false,
  fastagLookupEnabled: false,
  paymentsEnabled: false,
  paymentGateway: 'razorpay',
  serviceFees: {},
  razorpayKeyId: '',
  cashfreeEnabled: false,
  otpEnabled: false,
  emailEnabled: false,
  services: [],
}

const configSlice = createSlice({
  name: 'config',
  initialState,
  reducers: {
    setPublicConfig(state, action) {
      return { ...state, ...action.payload }
    },
    setServicesCatalog(state, action) {
      state.services = Array.isArray(action.payload) ? action.payload : []
    },
  },
})

export const { setPublicConfig, setServicesCatalog } = configSlice.actions
export default configSlice.reducer

