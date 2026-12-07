import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { normalizeRegNo } from '../utils/formatters'
import { validateIndianPlate } from '../utils/indianPlate'

const STORAGE_KEY = 'chalan_seva_vehicle_session_v1'

function readStoredSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return { activeRegistrationNumber: '', recentPlates: [], customerPhone: '', phoneOtpVerified: false }
    const parsed = JSON.parse(raw)
    return {
      activeRegistrationNumber: normalizeRegNo(parsed?.activeRegistrationNumber || ''),
      recentPlates: Array.isArray(parsed?.recentPlates) ? parsed.recentPlates.slice(0, 6) : [],
      customerPhone: String(parsed?.customerPhone || ''),
      phoneOtpVerified: Boolean(parsed?.phoneOtpVerified),
    }
  } catch {
    return { activeRegistrationNumber: '', recentPlates: [], customerPhone: '', phoneOtpVerified: false }
  }
}

const VehicleSessionContext = createContext(null)

export function VehicleSessionProvider({ children }) {
  const initial = readStoredSession()
  const [activeRegistrationNumber, setActiveRegState] = useState(initial.activeRegistrationNumber)
  const [recentPlates, setRecentPlates] = useState(initial.recentPlates)
  const [customerPhone, setCustomerPhoneState] = useState(initial.customerPhone)
  const [phoneOtpVerified, setPhoneOtpVerifiedState] = useState(initial.phoneOtpVerified)
  const [dashboardData, setDashboardData] = useState(null)

  const persist = useCallback((nextState) => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextState))
    } catch {
      // Ignore storage quota errors
    }
  }, [])

  const setActiveVehicle = useCallback((regNo, lookupPayload = null) => {
    const cleaned = normalizeRegNo(regNo)
    setActiveRegState(cleaned)
    if (lookupPayload) setDashboardData(lookupPayload)

    setRecentPlates((prev) => {
      const next = cleaned
        ? [cleaned, ...prev.filter((item) => item !== cleaned)].slice(0, 6)
        : prev
      persist({
        activeRegistrationNumber: cleaned,
        recentPlates: next,
        customerPhone,
        phoneOtpVerified,
      })
      return next
    })
  }, [customerPhone, phoneOtpVerified, persist])

  const setPhoneSession = useCallback((phone, verified = false) => {
    const cleaned = String(phone || '').replace(/[\s()-]/g, '').trim()
    setCustomerPhoneState(cleaned)
    setPhoneOtpVerifiedState(Boolean(verified))
    persist({
      activeRegistrationNumber,
      recentPlates,
      customerPhone: cleaned,
      phoneOtpVerified: Boolean(verified),
    })
  }, [activeRegistrationNumber, recentPlates, persist])

  const clearActiveVehicle = useCallback(() => {
    setActiveRegState('')
    setDashboardData(null)
    persist({
      activeRegistrationNumber: '',
      recentPlates,
      customerPhone,
      phoneOtpVerified,
    })
  }, [recentPlates, customerPhone, phoneOtpVerified, persist])

  const plateMeta = useMemo(
    () => (activeRegistrationNumber ? validateIndianPlate(activeRegistrationNumber) : null),
    [activeRegistrationNumber],
  )

  const value = useMemo(() => ({
    activeRegistrationNumber,
    plateMeta,
    recentPlates,
    customerPhone,
    phoneOtpVerified,
    dashboardData,
    setDashboardData,
    setActiveVehicle,
    setPhoneSession,
    clearActiveVehicle,
  }), [activeRegistrationNumber, plateMeta, recentPlates, customerPhone, phoneOtpVerified, dashboardData, setActiveVehicle, setPhoneSession, clearActiveVehicle])

  return (
    <VehicleSessionContext.Provider value={value}>
      {children}
    </VehicleSessionContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useVehicleSession() {
  const ctx = useContext(VehicleSessionContext)
  if (!ctx) {
    throw new Error('useVehicleSession must be used inside VehicleSessionProvider')
  }
  return ctx
}
