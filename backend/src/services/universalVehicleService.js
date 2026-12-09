const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const ConsentRecord = require('../models/ConsentRecord');
const LookupOtp = require('../models/LookupOtp');
const VehicleReport = require('../models/VehicleReport');
const VehicleSearch = require('../models/VehicleSearch');
const AppError = require('../utils/AppError');
const { generateOtpCode, hashToken } = require('./authTokenService');
const { dispatchSms } = require('./notifications');
const { parseIndianRegistrationNumber } = require('../utils/indianPlate');
const { MODULE_STATUSES, getProviderReadiness } = require('./serviceModuleHelper');
const { verifyVehicle } = require('./vehicleLookupService');
const { verifyChallans, OFFICIAL_ECHALLAN_PORTAL } = require('./challanService');
const { verifyInsurance } = require('./insuranceService');
const { verifyPuc } = require('./pucService');
const { verifyFitness } = require('./fitnessService');
const { verifyTax } = require('./vehicleTaxService');
const { verifyFastag } = require('./fastagService');

const memoryOtpStore = new Map();
const MAX_MEMORY_OTP_ENTRIES = 1000;

function setMemoryOtpEntry(key, entry) {
  const now = Date.now();
  for (const [k, v] of memoryOtpStore.entries()) {
    if (v.expiresAt <= now) memoryOtpStore.delete(k);
  }
  if (memoryOtpStore.size >= MAX_MEMORY_OTP_ENTRIES) {
    const oldestKey = memoryOtpStore.keys().next().value;
    if (oldestKey) memoryOtpStore.delete(oldestKey);
  }
  memoryOtpStore.set(key, entry);
}

function normalizeIndianPhone(value) {
  const cleaned = String(value || '').replace(/[\s()-]/g, '').trim();
  if (!cleaned) return '';
  if (!/^\+?[0-9]{10,15}$/.test(cleaned)) return null;
  return cleaned;
}

async function requestLookupOtp({ registrationNumber, phone }) {
  const parsed = parseIndianRegistrationNumber(registrationNumber);
  if (!parsed.valid) throw new AppError(400, 'VALIDATION_ERROR', parsed.reason);

  const normalizedPhone = normalizeIndianPhone(phone);
  if (!normalizedPhone) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid 10-digit mobile number for OTP.');
  }

  if (!config.smsConfigured) {
    throw new AppError(
      503,
      'SMS_PROVIDER_UNAVAILABLE',
      'Live SMS OTP delivery requires an authorized SMS gateway configuration. Your mobile number is recorded with consent for lookup tracking.',
    );
  }

  const otp = generateOtpCode();
  const otpHash = hashToken(otp);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  const delivery = await dispatchSms({
    phone: normalizedPhone,
    message: `Your CHALAN SEVA.org verification code for ${parsed.normalized} is ${otp}. Valid for 10 minutes.`,
  });

  if (!delivery.delivered) {
    throw new AppError(502, 'OTP_DELIVERY_FAILED', 'Could not send OTP via the configured SMS provider.');
  }

  if (mongoose.connection.readyState === 1) {
    await LookupOtp.create({
      registrationNumber: parsed.normalized,
      phone: normalizedPhone,
      otpHash,
      expiresAt,
    });
  } else {
    setMemoryOtpEntry(`${parsed.normalized}:${normalizedPhone}`, {
      otpHash,
      attempts: 0,
      verified: false,
      expiresAt: expiresAt.getTime(),
    });
  }

  return {
    sent: true,
    registrationNumber: parsed.normalized,
    phone: normalizedPhone,
    expiresInSeconds: 600,
    message: 'OTP sent to your mobile number.',
  };
}

async function verifyLookupOtp({ registrationNumber, phone, otp }) {
  const parsed = parseIndianRegistrationNumber(registrationNumber);
  if (!parsed.valid) throw new AppError(400, 'VALIDATION_ERROR', parsed.reason);

  const normalizedPhone = normalizeIndianPhone(phone);
  if (!normalizedPhone) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid 10-digit mobile number.');
  }
  const cleanOtp = String(otp || '').trim();
  if (!/^[0-9]{6}$/.test(cleanOtp)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Enter the 6-digit OTP code.');
  }

  const candidateHash = hashToken(cleanOtp);

  if (mongoose.connection.readyState === 1) {
    const doc = await LookupOtp.findOne({
      registrationNumber: parsed.normalized,
      phone: normalizedPhone,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!doc) throw new AppError(400, 'OTP_INVALID_OR_EXPIRED', 'The verification code is invalid or has expired.');
    if (doc.attempts >= 5) throw new AppError(429, 'OTP_ATTEMPTS_EXCEEDED', 'Too many incorrect OTP attempts. Request a new code.');
    if (doc.otpHash !== candidateHash) {
      await LookupOtp.updateOne({ _id: doc._id }, { $inc: { attempts: 1 } });
      throw new AppError(400, 'OTP_INCORRECT', 'The OTP code entered is incorrect.');
    }
    doc.verified = true;
    await doc.save();
  } else {
    const key = `${parsed.normalized}:${normalizedPhone}`;
    const entry = memoryOtpStore.get(key);
    if (!entry || entry.expiresAt < Date.now()) {
      throw new AppError(400, 'OTP_INVALID_OR_EXPIRED', 'The verification code is invalid or has expired.');
    }
    if (entry.attempts >= 5) throw new AppError(429, 'OTP_ATTEMPTS_EXCEEDED', 'Too many incorrect OTP attempts.');
    if (entry.otpHash !== candidateHash) {
      entry.attempts += 1;
      throw new AppError(400, 'OTP_INCORRECT', 'The OTP code entered is incorrect.');
    }
    entry.verified = true;
  }

  return {
    verified: true,
    registrationNumber: parsed.normalized,
    phone: normalizedPhone,
  };
}

let cachedGoogleCerts = { certs: null, expiresAt: 0 };

async function getFirebasePublicCerts() {
  if (cachedGoogleCerts.certs && cachedGoogleCerts.expiresAt > Date.now()) {
    return cachedGoogleCerts.certs;
  }
  const response = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
    { signal: AbortSignal.timeout(10000) },
  );
  if (!response.ok) {
    throw new AppError(502, 'FIREBASE_CERTS_UNAVAILABLE', 'Unable to verify Firebase authentication right now.');
  }
  const certs = await response.json();
  cachedGoogleCerts = { certs, expiresAt: Date.now() + 60 * 60 * 1000 };
  return certs;
}

async function verifyFirebaseLookupToken({ registrationNumber, phone, idToken }) {
  const parsed = parseIndianRegistrationNumber(registrationNumber);
  if (!parsed.valid) throw new AppError(400, 'VALIDATION_ERROR', parsed.reason);

  const normalizedPhone = normalizeIndianPhone(phone);
  if (!normalizedPhone) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid 10-digit mobile number.');
  }
  if (!config.firebaseProjectId) {
    throw new AppError(503, 'FIREBASE_NOT_CONFIGURED', 'FIREBASE_PROJECT_ID is not configured on the server.');
  }
  const token = String(idToken || '').trim();
  if (!token) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Firebase verification token is required.');
  }

  const decodedHeader = jwt.decode(token, { complete: true });
  const kid = decodedHeader?.header?.kid;
  if (!kid) {
    throw new AppError(401, 'FIREBASE_TOKEN_INVALID', 'Invalid Firebase ID token.');
  }

  const certs = await getFirebasePublicCerts();
  const cert = certs?.[kid];
  if (!cert) {
    throw new AppError(401, 'FIREBASE_TOKEN_INVALID', 'Firebase signing key not found.');
  }

  let payload;
  try {
    payload = jwt.verify(token, cert, {
      algorithms: ['RS256'],
      audience: config.firebaseProjectId,
      issuer: `https://securetoken.google.com/${config.firebaseProjectId}`,
    });
  } catch {
    throw new AppError(401, 'FIREBASE_TOKEN_INVALID', 'Firebase OTP session is invalid or expired.');
  }

  if (!payload?.sub || !payload?.phone_number) {
    throw new AppError(401, 'FIREBASE_TOKEN_INVALID', 'Firebase token does not contain a verified phone number.');
  }

  const tokenDigits = String(payload.phone_number).replace(/\D/g, '').slice(-10);
  const inputDigits = normalizedPhone.replace(/\D/g, '').slice(-10);
  if (!tokenDigits || tokenDigits !== inputDigits) {
    throw new AppError(403, 'PHONE_MISMATCH', 'Verified Firebase phone number does not match the entered mobile number.');
  }

  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  if (mongoose.connection.readyState === 1) {
    await LookupOtp.create({
      registrationNumber: parsed.normalized,
      phone: normalizedPhone,
      otpHash: hashToken(`firebase:${payload.sub}:${Date.now()}`),
      verified: true,
      expiresAt,
    });
  } else {
    setMemoryOtpEntry(`${parsed.normalized}:${normalizedPhone}`, {
      otpHash: hashToken(`firebase:${payload.sub}`),
      attempts: 0,
      verified: true,
      expiresAt: expiresAt.getTime(),
    });
  }

  return {
    verified: true,
    provider: 'firebase',
    registrationNumber: parsed.normalized,
    phone: normalizedPhone,
  };
}

function buildOwnerInfoCard({ vehicleModule, consent, ownerAccessAuthorized }) {
  const checkedAt = new Date().toISOString();
  if (consent !== true) {
    return {
      moduleKey: 'owner_information',
      title: 'Available Owner Information',
      status: MODULE_STATUSES.APPROVAL_REQUIRED,
      authorized: false,
      dataSource: 'Consent Gate',
      lastCheckedAt: checkedAt,
      message: 'User consent and legal authorization are required before displaying any owner information.',
      data: null,
    };
  }

  if (vehicleModule.status === MODULE_STATUSES.NOT_CONNECTED) {
    return {
      moduleKey: 'owner_information',
      title: 'Available Owner Information',
      status: MODULE_STATUSES.NOT_CONNECTED,
      authorized: false,
      dataSource: 'Not Connected',
      lastCheckedAt: checkedAt,
      message: 'Connect an authorized VAHAN / RC provider to retrieve legally permitted ownership status.',
      data: null,
    };
  }

  if (!ownerAccessAuthorized) {
    return {
      moduleKey: 'owner_information',
      title: 'Available Owner Information',
      status: MODULE_STATUSES.APPROVAL_REQUIRED,
      authorized: false,
      dataSource: 'Privacy & Consent Policy',
      lastCheckedAt: checkedAt,
      message: 'Private owner details remain masked until legal authorization and owner-disclosure approval are satisfied.',
      data: {
        personalInfoMasked: true,
        financerStatus: vehicleModule.data?.financerStatus || 'Not Provided',
        blacklistStatus: vehicleModule.data?.blacklistStatus || 'Not Reported',
      },
    };
  }

  return {
    moduleKey: 'owner_information',
    title: 'Available Owner Information',
    status: vehicleModule.status === MODULE_STATUSES.VERIFIED ? MODULE_STATUSES.VERIFIED : vehicleModule.status,
    authorized: true,
    dataSource: vehicleModule.dataSource,
    lastCheckedAt: vehicleModule.lastCheckedAt || checkedAt,
    message: 'Permitted non-sensitive ownership summary displayed under user consent.',
    data: {
      personalInfoMasked: true,
      financerStatus: vehicleModule.data?.financerStatus || 'Not Provided',
      blacklistStatus: vehicleModule.data?.blacklistStatus || 'Not Reported',
      registrationAuthority: vehicleModule.data?.registrationAuthority || '',
    },
  };
}

function buildChallanCards(challanModule) {
  const checkedAt = challanModule.lastCheckedAt || new Date().toISOString();
  if (challanModule.status === MODULE_STATUSES.NOT_CONNECTED || !challanModule.data) {
    return [
      {
        moduleKey: 'pending_challans',
        title: 'Pending Challans',
        status: challanModule.status,
        authorized: challanModule.authorized,
        dataSource: challanModule.dataSource,
        lastCheckedAt: checkedAt,
        message: challanModule.message,
        officialPortalUrl: OFFICIAL_ECHALLAN_PORTAL,
        data: null,
      },
      {
        moduleKey: 'paid_challans',
        title: 'Paid Challans',
        status: challanModule.status,
        authorized: challanModule.authorized,
        dataSource: challanModule.dataSource,
        lastCheckedAt: checkedAt,
        message: challanModule.message,
        officialPortalUrl: OFFICIAL_ECHALLAN_PORTAL,
        data: null,
      },
    ];
  }

  const records = challanModule.data.records || [];
  const pendingRecords = records.filter((item) => ['pending', 'under_process', 'processing', 'unknown'].includes(item.status));
  const paidRecords = records.filter((item) => ['paid', 'disposed'].includes(item.status));

  return [
    {
      moduleKey: 'pending_challans',
      title: 'Pending Challans',
      status: pendingRecords.length > 0 ? MODULE_STATUSES.PENDING : MODULE_STATUSES.VERIFIED,
      authorized: true,
      dataSource: challanModule.dataSource,
      lastCheckedAt: checkedAt,
      message: pendingRecords.length > 0
        ? `${pendingRecords.length} pending challan(s) found totaling INR ${challanModule.data.totalPendingAmount || 0}.`
        : 'No pending traffic challans reported by the authorized provider.',
      officialPortalUrl: OFFICIAL_ECHALLAN_PORTAL,
      data: {
        count: pendingRecords.length,
        totalAmount: challanModule.data.totalPendingAmount || 0,
        records: pendingRecords,
      },
    },
    {
      moduleKey: 'paid_challans',
      title: 'Paid Challans',
      status: MODULE_STATUSES.VERIFIED,
      authorized: true,
      dataSource: challanModule.dataSource,
      lastCheckedAt: checkedAt,
      message: `${paidRecords.length} settled/paid challan record(s) retrieved.`,
      officialPortalUrl: OFFICIAL_ECHALLAN_PORTAL,
      data: {
        count: paidRecords.length,
        records: paidRecords,
      },
    },
  ];
}

function buildDashboardCards({ vehicleModule, challanModule, insuranceModule, pucModule, fitnessModule, taxModule, consent, ownerAccessAuthorized }) {
  const [pendingChallansCard, paidChallansCard] = buildChallanCards(challanModule);
  const ownerCard = buildOwnerInfoCard({ vehicleModule, consent, ownerAccessAuthorized });

  return [
    {
      moduleKey: 'vehicle_details',
      title: 'Vehicle Details',
      status: vehicleModule.status,
      authorized: vehicleModule.authorized,
      dataSource: vehicleModule.dataSource,
      lastCheckedAt: vehicleModule.lastCheckedAt,
      message: vehicleModule.message,
      data: vehicleModule.data,
    },
    pendingChallansCard,
    paidChallansCard,
    insuranceModule,
    pucModule,
    fitnessModule,
    taxModule,
    ownerCard,
  ];
}

async function persistSearchRecords({
  parsedPlate,
  phone,
  otpVerified,
  consent,
  requestId,
  userId,
  ipAddress,
  userAgent,
  cards,
  summary,
}) {
  if (mongoose.connection.readyState !== 1) return null;

  const vehicleCard = cards.find((c) => c.moduleKey === 'vehicle_details');
  const pendingChallanCard = cards.find((c) => c.moduleKey === 'pending_challans');
  const insuranceCard = cards.find((c) => c.moduleKey === 'insurance');

  const activeChallanCount = Number(pendingChallanCard?.data?.count || 0);
  const challanStatus = pendingChallanCard?.status || MODULE_STATUSES.NOT_CONNECTED;
  const insuranceStatus = insuranceCard?.status || MODULE_STATUSES.NOT_CONNECTED;
  const insuranceValidUpto = insuranceCard?.data?.insuranceValidUpto || vehicleCard?.data?.insuranceValidity || null;
  const vehicleDetails = vehicleCard?.data ? {
    manufacturer: vehicleCard.data.manufacturer || '',
    model: vehicleCard.data.model || '',
    vehicleClass: vehicleCard.data.vehicleClass || '',
    fuelType: vehicleCard.data.fuelType || '',
    registrationAuthority: vehicleCard.data.registrationAuthority || parsedPlate.rtoCode,
    vehicleStatus: vehicleCard.data.vehicleStatus || '',
  } : {
    stateName: parsedPlate.stateName,
    rtoCode: parsedPlate.rtoCode,
  };

  let consentDoc = null;
  try {
    consentDoc = await ConsentRecord.create({
      user: userId || undefined,
      registrationNumber: parsedPlate.normalized,
      purpose: 'universal_vehicle_lookup',
      scopes: ['vehicle_rc', 'challan', 'insurance', 'puc', 'fitness', 'tax', 'fastag'],
      consentGiven: consent === true,
      consentedAt: new Date(),
      requestId,
      ipAddress,
      userAgent: userAgent ? String(userAgent).slice(0, 300) : undefined,
    });
  } catch {
    // Non-blocking audit persistence
  }

  try {
    await VehicleSearch.create({
      user: userId || undefined,
      serviceType: 'vehicle_info',
      searchType: 'vehicle',
      query: parsedPlate.normalized,
      phone: phone || undefined,
      otpVerified: Boolean(otpVerified),
      state: parsedPlate.stateName,
      consentGiven: consent === true,
      consentAt: new Date(),
      providerCode: 'universal_vehicle_lookup',
      status: cards.some((card) => card.status === MODULE_STATUSES.VERIFIED || card.status === MODULE_STATUSES.PENDING) ? 'success' : 'unavailable',
      resultCount: cards.filter((card) => card.authorized).length,
      vehicleDetails,
      activeChallanCount,
      challanStatus,
      insuranceStatus,
      insuranceValidUpto: insuranceValidUpto ? new Date(insuranceValidUpto) : undefined,
      resultSummary: {
        stateCode: parsedPlate.stateCode,
        rtoCode: parsedPlate.rtoCode,
        statuses: cards.reduce((acc, card) => ({ ...acc, [card.moduleKey]: card.status }), {}),
      },
      ipAddress,
    });
  } catch {
    // Non-blocking history persistence
  }

  try {
    await VehicleReport.findOneAndUpdate(
      { registrationNumber: parsedPlate.normalized, user: userId || null },
      {
        $set: {
          phone: phone || undefined,
          otpVerified: Boolean(otpVerified),
          stateCode: parsedPlate.stateCode,
          stateName: parsedPlate.stateName,
          rtoCode: parsedPlate.rtoCode,
          consentRecord: consentDoc?._id,
          activeChallanCount,
          challanStatus,
          insuranceStatus,
          insuranceValidUpto: insuranceValidUpto ? new Date(insuranceValidUpto) : undefined,
          summary,
          modules: cards.map((c) => ({
            moduleKey: c.moduleKey,
            title: c.title,
            status: c.status,
            authorized: Boolean(c.authorized),
            dataSource: c.dataSource || 'Not Connected',
            lastCheckedAt: c.lastCheckedAt ? new Date(c.lastCheckedAt) : new Date(),
            message: c.message,
            errorCode: c.errorCode,
            data: c.data,
          })),
          lastLookupAt: new Date(),
        },
      },
      { upsert: true, new: true },
    );
  } catch {
    // Non-blocking report cache persistence
  }

  return consentDoc;
}

async function performUniversalLookup({
  registrationNumber,
  phone,
  otpVerified = false,
  consent,
  otp,
  state,
  receiptNumber,
  chassisLast5,
  ownerAccessAuthorized = false,
  requestId,
  userId,
  ipAddress,
  userAgent,
}) {
  const parsed = parseIndianRegistrationNumber(registrationNumber);
  if (!parsed.valid) {
    throw new AppError(400, 'VALIDATION_ERROR', parsed.reason);
  }
  const normalizedPhone = normalizeIndianPhone(phone);
  if (normalizedPhone === null) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid 10-digit mobile number.');
  }
  if (consent !== true) {
    throw new AppError(400, 'CONSENT_REQUIRED', 'Explicit user consent is required to look up vehicle records.');
  }

  const effectiveState = state || parsed.stateName;

  const [vehicleModule, challanModule, insuranceModule, pucModule, fitnessModule, taxModule, fastagModule] = await Promise.all([
    verifyVehicle({
      registrationNumber: parsed.normalized,
      consent,
      otp,
      includeRcDetails: true,
      requestId,
      userId,
    }),
    verifyChallans({
      registrationNumber: parsed.normalized,
      searchType: 'vehicle',
      state: effectiveState,
      consent,
      requestId,
      userId,
    }),
    verifyInsurance({ registrationNumber: parsed.normalized, consent, requestId, userId }),
    verifyPuc({ registrationNumber: parsed.normalized, consent, requestId, userId }),
    verifyFitness({ registrationNumber: parsed.normalized, consent, requestId, userId }),
    verifyTax({
      registrationNumber: parsed.normalized,
      receiptNumber,
      state: effectiveState,
      chassisLast5,
      consent,
      requestId,
      userId,
    }),
    verifyFastag({ vehicleNumber: parsed.normalized, consent, requestId, userId }),
  ]);

  const cards = buildDashboardCards({
    vehicleModule,
    challanModule,
    insuranceModule,
    pucModule,
    fitnessModule,
    taxModule,
    consent,
    ownerAccessAuthorized,
  });

  const summary = {
    registrationNumber: parsed.normalized,
    format: parsed.format,
    stateCode: parsed.stateCode,
    stateName: parsed.stateName,
    rtoCode: parsed.rtoCode,
    vehicle: vehicleModule.data,
    challansSummary: challanModule.data ? {
      pendingCount: challanModule.data.pendingCount,
      paidCount: challanModule.data.paidCount,
      disputedCount: challanModule.data.disputedCount,
      totalPendingAmount: challanModule.data.totalPendingAmount,
      officialPortalUrl: OFFICIAL_ECHALLAN_PORTAL,
    } : {
      pendingCount: null,
      paidCount: null,
      disputedCount: null,
      totalPendingAmount: null,
      officialPortalUrl: OFFICIAL_ECHALLAN_PORTAL,
    },
    fastag: fastagModule,
    readiness: getProviderReadiness(),
    generatedAt: new Date().toISOString(),
  };

  await persistSearchRecords({
    parsedPlate: parsed,
    phone: normalizedPhone,
    otpVerified,
    consent,
    requestId,
    userId,
    ipAddress,
    userAgent,
    cards,
    summary,
  });

  return {
    registrationNumber: parsed.normalized,
    customerPhone: normalizedPhone || undefined,
    otpVerified: Boolean(otpVerified),
    plateInfo: parsed,
    summary,
    cards,
    modules: {
      vehicleDetails: vehicleModule,
      challans: challanModule,
      insurance: insuranceModule,
      puc: pucModule,
      fitness: fitnessModule,
      tax: taxModule,
      fastag: fastagModule,
    },
    officialEchallanPortal: OFFICIAL_ECHALLAN_PORTAL,
    disclaimer: 'CHALAN SEVA.org is an independent platform. Records are shown strictly from authorized APIs with user consent; private personal owner data is never fabricated or exposed.',
  };
}

async function getVehicleSnapshot({ registrationNumber, userId }) {
  const parsed = parseIndianRegistrationNumber(registrationNumber);
  if (!parsed.valid) {
    throw new AppError(400, 'VALIDATION_ERROR', parsed.reason);
  }

  let stored = null;
  if (mongoose.connection.readyState === 1) {
    stored = await VehicleReport.findOne({
      registrationNumber: parsed.normalized,
      ...(userId ? { user: userId } : { user: null }),
    }).sort({ updatedAt: -1 }).lean();
  }

  if (stored) {
    return {
      registrationNumber: parsed.normalized,
      plateInfo: parsed,
      summary: stored.summary || {},
      cards: stored.modules || [],
      lastLookupAt: stored.lastLookupAt,
      cached: true,
      officialEchallanPortal: OFFICIAL_ECHALLAN_PORTAL,
    };
  }

  const now = new Date().toISOString();
  const readiness = getProviderReadiness();
  const defaultModules = [
    { key: 'vehicle_details', title: 'Vehicle Details', ready: readiness.vehicle },
    { key: 'pending_challans', title: 'Pending Challans', ready: readiness.challan },
    { key: 'paid_challans', title: 'Paid Challans', ready: readiness.challan },
    { key: 'insurance', title: 'Insurance Status', ready: readiness.insurance },
    { key: 'puc', title: 'PUC Status', ready: readiness.puc },
    { key: 'fitness', title: 'Fitness Status', ready: readiness.fitness },
    { key: 'tax', title: 'Tax Status', ready: readiness.taxReceipt },
    { key: 'owner_information', title: 'Available Owner Information', ready: false },
  ];

  return {
    registrationNumber: parsed.normalized,
    plateInfo: parsed,
    summary: {
      registrationNumber: parsed.normalized,
      stateCode: parsed.stateCode,
      stateName: parsed.stateName,
      rtoCode: parsed.rtoCode,
      readiness,
    },
    cards: defaultModules.map((item) => ({
      moduleKey: item.key,
      title: item.title,
      status: item.ready ? MODULE_STATUSES.APPROVAL_REQUIRED : MODULE_STATUSES.NOT_CONNECTED,
      authorized: false,
      dataSource: item.ready ? 'Consent Required' : 'Not Connected',
      lastCheckedAt: now,
      message: item.ready
        ? 'Run Universal Vehicle Lookup with user consent to query this authorized integration.'
        : 'Authorized provider is not connected yet for this module.',
      officialPortalUrl: item.key.includes('challan') ? OFFICIAL_ECHALLAN_PORTAL : undefined,
      data: null,
    })),
    cached: false,
    officialEchallanPortal: OFFICIAL_ECHALLAN_PORTAL,
  };
}

async function buildVehicleReport({ registrationNumber, userId }) {
  const snapshot = await getVehicleSnapshot({ registrationNumber, userId });
  const vehicleCard = (snapshot.cards || []).find((c) => c.moduleKey === 'vehicle_details');
  const permittedVehicleFields = vehicleCard?.data ? {
    registrationNumber: snapshot.registrationNumber,
    manufacturer: vehicleCard.data.manufacturer || 'Not Available',
    model: vehicleCard.data.model || 'Not Available',
    vehicleClass: vehicleCard.data.vehicleClass || 'Not Available',
    fuelType: vehicleCard.data.fuelType || 'Not Available',
    registrationDate: vehicleCard.data.registrationDate || null,
    registrationAuthority: vehicleCard.data.registrationAuthority || snapshot.plateInfo.rtoCode,
    vehicleStatus: vehicleCard.data.vehicleStatus || 'Not Available',
    fitnessValidity: vehicleCard.data.fitnessValidity || null,
    insuranceValidity: vehicleCard.data.insuranceValidity || null,
  } : {
    registrationNumber: snapshot.registrationNumber,
    stateName: snapshot.plateInfo.stateName,
    rtoCode: snapshot.plateInfo.rtoCode,
    statusNote: 'Authorized VAHAN / RC provider is not connected yet.',
  };

  return {
    reportId: `CSV-RPT-${snapshot.registrationNumber}-${Date.now().toString(36).toUpperCase()}`,
    generatedAt: new Date().toISOString(),
    registrationNumber: snapshot.registrationNumber,
    plateInfo: snapshot.plateInfo,
    permittedVehicleFields,
    moduleStatuses: (snapshot.cards || []).map((card) => ({
      moduleKey: card.moduleKey,
      title: card.title,
      status: card.status,
      authorized: Boolean(card.authorized),
      dataSource: card.dataSource,
      lastCheckedAt: card.lastCheckedAt,
      message: card.message,
    })),
    officialEchallanPortal: OFFICIAL_ECHALLAN_PORTAL,
    complianceNote: 'This report includes only legally permitted verification status fields. Sensitive owner personal identifiers (Aadhaar, PAN, residential address, phone) are excluded.',
  };
}

module.exports = {
  requestLookupOtp,
  verifyLookupOtp,
  verifyFirebaseLookupToken,
  performUniversalLookup,
  getVehicleSnapshot,
  buildVehicleReport,
};

