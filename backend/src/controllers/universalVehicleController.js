const AppError = require('../utils/AppError');
const { parseIndianRegistrationNumber } = require('../utils/indianPlate');
const {
  requestLookupOtp,
  verifyLookupOtp,
  verifyFirebaseLookupToken,
  performUniversalLookup,
  getVehicleSnapshot,
  buildVehicleReport,
} = require('../services/universalVehicleService');
const { verifyChallans } = require('../services/challanService');
const { verifyInsurance } = require('../services/insuranceService');
const { verifyPuc } = require('../services/pucService');
const { verifyFitness } = require('../services/fitnessService');
const { verifyTax } = require('../services/vehicleTaxService');
const { verifyFastag } = require('../services/fastagService');
const { generateVehicleReportPdf } = require('../services/pdfReportService');

function validatePlateParam(req) {
  const parsed = parseIndianRegistrationNumber(req.params.registrationNumber);
  if (!parsed.valid) {
    throw new AppError(400, 'VALIDATION_ERROR', parsed.reason);
  }
  return parsed;
}

exports.requestOtpForLookup = async (req, res) => {
  const result = await requestLookupOtp({
    registrationNumber: req.body?.registrationNumber,
    phone: req.body?.phone,
  });
  res.json(result);
};

exports.verifyOtpForLookup = async (req, res) => {
  const result = await verifyLookupOtp({
    registrationNumber: req.body?.registrationNumber,
    phone: req.body?.phone,
    otp: req.body?.otp,
  });
  res.json(result);
};

exports.verifyFirebaseOtpForLookup = async (req, res) => {
  const result = await verifyFirebaseLookupToken({
    registrationNumber: req.body?.registrationNumber,
    phone: req.body?.phone,
    idToken: req.body?.idToken,
  });
  res.json(result);
};

exports.lookupUniversalVehicle = async (req, res) => {
  const {
    registrationNumber,
    phone,
    otpVerified,
    consent,
    otp,
    state,
    receiptNumber,
    chassisLast5,
    ownerAccessAuthorized,
  } = req.body || {};

  const result = await performUniversalLookup({
    registrationNumber,
    phone,
    otpVerified,
    consent,
    otp,
    state,
    receiptNumber,
    chassisLast5,
    ownerAccessAuthorized: Boolean(ownerAccessAuthorized && req.user),
    requestId: req.requestId,
    userId: req.user?._id,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });

  res.json(result);
};

exports.getVehicleByRegistration = async (req, res) => {
  const parsed = validatePlateParam(req);
  const snapshot = await getVehicleSnapshot({
    registrationNumber: parsed.normalized,
    userId: req.user?._id,
  });
  res.json(snapshot);
};

exports.checkVehicleChallans = async (req, res) => {
  const parsed = validatePlateParam(req);
  const moduleResult = await verifyChallans({
    registrationNumber: parsed.normalized,
    searchType: 'vehicle',
    state: req.body?.state || parsed.stateName,
    consent: req.body?.consent,
    requestId: req.requestId,
    userId: req.user?._id,
  });
  res.json({
    registrationNumber: parsed.normalized,
    plateInfo: parsed,
    module: moduleResult,
  });
};

exports.checkVehicleInsurance = async (req, res) => {
  const parsed = validatePlateParam(req);
  const moduleResult = await verifyInsurance({
    registrationNumber: parsed.normalized,
    consent: req.body?.consent,
    requestId: req.requestId,
    userId: req.user?._id,
  });
  res.json({
    registrationNumber: parsed.normalized,
    plateInfo: parsed,
    module: moduleResult,
  });
};

exports.checkVehiclePuc = async (req, res) => {
  const parsed = validatePlateParam(req);
  const moduleResult = await verifyPuc({
    registrationNumber: parsed.normalized,
    consent: req.body?.consent,
    requestId: req.requestId,
    userId: req.user?._id,
  });
  res.json({
    registrationNumber: parsed.normalized,
    plateInfo: parsed,
    module: moduleResult,
  });
};

exports.checkVehicleFitness = async (req, res) => {
  const parsed = validatePlateParam(req);
  const moduleResult = await verifyFitness({
    registrationNumber: parsed.normalized,
    consent: req.body?.consent,
    requestId: req.requestId,
    userId: req.user?._id,
  });
  res.json({
    registrationNumber: parsed.normalized,
    plateInfo: parsed,
    module: moduleResult,
  });
};

exports.checkVehicleTax = async (req, res) => {
  const parsed = validatePlateParam(req);
  const moduleResult = await verifyTax({
    registrationNumber: parsed.normalized,
    receiptNumber: req.body?.receiptNumber,
    state: req.body?.state || parsed.stateName,
    chassisLast5: req.body?.chassisLast5,
    consent: req.body?.consent,
    requestId: req.requestId,
    userId: req.user?._id,
  });
  res.json({
    registrationNumber: parsed.normalized,
    plateInfo: parsed,
    module: moduleResult,
  });
};

exports.checkVehicleFastag = async (req, res) => {
  const parsed = validatePlateParam(req);
  const moduleResult = await verifyFastag({
    vehicleNumber: parsed.normalized,
    tagId: req.body?.tagId,
    consent: req.body?.consent,
    requestId: req.requestId,
    userId: req.user?._id,
  });
  res.json({
    registrationNumber: parsed.normalized,
    plateInfo: parsed,
    module: moduleResult,
  });
};

exports.getVehicleReport = async (req, res) => {
  const parsed = validatePlateParam(req);
  const report = await buildVehicleReport({
    registrationNumber: parsed.normalized,
    userId: req.user?._id,
  });

  if (String(req.query?.format || '').toLowerCase() === 'pdf') {
    const pdfBuffer = generateVehicleReportPdf(report);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="chalan-seva-report-${parsed.normalized}.pdf"`);
    res.send(pdfBuffer);
    return;
  }

  res.json({ report });
};

