import { getApps, initializeApp } from 'firebase/app'
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
}

let recaptchaVerifierInstance = null

export function isFirebasePhoneAuthConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId,
  )
}

function getFirebaseAuth() {
  if (!isFirebasePhoneAuthConfigured()) {
    throw new Error('Firebase Phone Auth is not configured.')
  }
  const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig)
  return getAuth(app)
}

export function formatIndianE164(phone) {
  const cleaned = String(phone || '').replace(/[\s()-]/g, '').trim()
  if (cleaned.startsWith('+')) return cleaned
  const digits = cleaned.replace(/\D/g, '')
  if (digits.length === 10) return `+91${digits}`
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`
  return `+${digits}`
}

export function clearFirebaseRecaptcha() {
  if (recaptchaVerifierInstance) {
    try {
      recaptchaVerifierInstance.clear()
    } catch {
      // ignore cleanup error
    }
    recaptchaVerifierInstance = null
  }
}

export async function sendFirebasePhoneOtp(phone, containerId = 'cs-firebase-recaptcha') {
  const auth = getFirebaseAuth()
  clearFirebaseRecaptcha()
  recaptchaVerifierInstance = new RecaptchaVerifier(auth, containerId, { size: 'invisible' })
  const e164Phone = formatIndianE164(phone)
  return signInWithPhoneNumber(auth, e164Phone, recaptchaVerifierInstance)
}

export async function confirmFirebasePhoneOtp(confirmationResult, otp) {
  if (!confirmationResult) {
    throw new Error('Request an OTP first before verifying.')
  }
  const credential = await confirmationResult.confirm(String(otp || '').trim())
  const idToken = await credential.user.getIdToken()
  return {
    idToken,
    phoneNumber: credential.user.phoneNumber || '',
  }
}

