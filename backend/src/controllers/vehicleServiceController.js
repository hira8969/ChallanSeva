const VehicleSearch = require('../models/VehicleSearch');
const { lookupVehicleRegistration } = require('../integrations/vehicleRegistrationAdapter');
const { lookupRcDetails } = require('../integrations/rcDetailsAdapter');
const { verifyVehicleTaxReceipt } = require('../integrations/apiSetuTaxAdapter');
const { lookupInsurance } = require('../integrations/insuranceAdapter');
const { lookupPuc } = require('../integrations/pucAdapter');
const { lookupFitness } = require('../integrations/fitnessAdapter');
const { lookupDrivingLicence } = require('../integrations/drivingLicenceAdapter');
const { lookupVehicleHistory } = require('../integrations/vehicleHistoryAdapter');
const { lookupFastag } = require('../integrations/fastagAdapter');
const { searchRtoOffices } = require('../integrations/rtoDirectory');

async function runTrackedLookup({ req, serviceType, searchType, query, providerCode, executor }) {
  const startedAt = Date.now();
  const phone = typeof req.body?.phone === 'string'
    ? req.body.phone.replace(/[\s()-]/g, '').slice(0, 20)
    : undefined;
  const otpVerified = Boolean(req.body?.otpVerified);
  try {
    const result = await executor();
    await VehicleSearch.create({
      user: req.user?._id,
      serviceType,
      searchType,
      query,
      phone,
      otpVerified,
      state: req.body?.state || undefined,
      consentGiven: true,
      consentAt: new Date(),
      providerCode,
      status: 'success',
      resultCount: 1,
      vehicleDetails: result?.manufacturer || result?.model || result?.vehicleClass
        ? {
          manufacturer: result.manufacturer || '',
          model: result.model || '',
          vehicleClass: result.vehicleClass || '',
          fuelType: result.fuelType || '',
          registrationAuthority: result.registrationAuthority || '',
          vehicleStatus: result.vehicleStatus || '',
        }
        : undefined,
      insuranceStatus: result?.insuranceValidUpto ? 'Verified' : undefined,
      insuranceValidUpto: result?.insuranceValidUpto ? new Date(result.insuranceValidUpto) : undefined,
      resultSummary: {
        status:
          result.vehicleStatus ||
          result.rcStatus ||
          result.receiptStatus ||
          result.status ||
          result.dlStatus ||
          result.tagStatus ||
          'fetched',
      },
      responseTimeMs: Date.now() - startedAt,
      ipAddress: req.ip,
    });
    return result;
  } catch (error) {
    await VehicleSearch.create({
      user: req.user?._id,
      serviceType,
      searchType,
      query,
      phone,
      otpVerified,
      state: req.body?.state || undefined,
      consentGiven: Boolean(req.body?.consent),
      consentAt: new Date(),
      providerCode,
      status: error.statusCode === 503 ? 'unavailable' : 'error',
      errorCode: error.code,
      responseTimeMs: Date.now() - startedAt,
      ipAddress: req.ip,
    }).catch(() => {});
    throw error;
  }
}

exports.searchRto = (req, res) => {
  const offices = searchRtoOffices({
    query: req.query.query || '',
    state: req.query.state || '',
  });
  res.json({ offices, total: offices.length });
};

exports.getSearchHistory = async (req, res) => {
  const searches = await VehicleSearch.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json({ searches });
};

exports.getVehicleInfo = async (req, res) => {
  const reg = req.body.registrationNumber.replace(/[\s-]/g, '').toUpperCase();
  const vehicle = await runTrackedLookup({
    req,
    serviceType: 'vehicle_info',
    searchType: 'vehicle',
    query: reg,
    providerCode: 'vahan_vehicle_info',
    executor: () => lookupVehicleRegistration({
      registrationNumber: reg,
      consent: req.body.consent,
      requestId: req.requestId,
      userId: req.user?._id,
    }),
  });
  res.json({ vehicle });
};

exports.getRcDetails = async (req, res) => {
  const reg = req.body.registrationNumber.replace(/[\s-]/g, '').toUpperCase();
  const rc = await runTrackedLookup({
    req,
    serviceType: 'rc_info',
    searchType: 'vehicle',
    query: reg,
    providerCode: 'vahan_rc_details',
    executor: () => lookupRcDetails({
      registrationNumber: reg,
      consent: req.body.consent,
      otp: req.body.otp,
      requestId: req.requestId,
      userId: req.user?._id,
    }),
  });
  res.json({ rc });
};

exports.verifyTaxReceipt = async (req, res) => {
  const reg = req.body.registrationNumber.replace(/[\s-]/g, '').toUpperCase();
  const taxReceipt = await runTrackedLookup({
    req,
    serviceType: 'tax_receipt',
    searchType: 'tax_receipt',
    query: reg,
    providerCode: 'api_setu_tax_receipt',
    executor: () => verifyVehicleTaxReceipt({
      registrationNumber: reg,
      receiptNumber: req.body.receiptNumber,
      state: req.body.state,
      chassisLast5: req.body.chassisLast5,
      consent: req.body.consent,
      requestId: req.requestId,
      userId: req.user?._id,
    }),
  });
  res.json({ taxReceipt });
};

exports.getInsuranceInfo = async (req, res) => {
  const reg = req.body.registrationNumber.replace(/[\s-]/g, '').toUpperCase();
  const insurance = await runTrackedLookup({
    req,
    serviceType: 'insurance',
    searchType: 'vehicle',
    query: reg,
    providerCode: 'vahan_insurance',
    executor: () => lookupInsurance({
      registrationNumber: reg,
      consent: req.body.consent,
      requestId: req.requestId,
      userId: req.user?._id,
    }),
  });
  res.json({ insurance });
};

exports.getPucInfo = async (req, res) => {
  const reg = req.body.registrationNumber.replace(/[\s-]/g, '').toUpperCase();
  const puc = await runTrackedLookup({
    req,
    serviceType: 'puc',
    searchType: 'vehicle',
    query: reg,
    providerCode: 'vahan_puc',
    executor: () => lookupPuc({
      registrationNumber: reg,
      consent: req.body.consent,
      requestId: req.requestId,
      userId: req.user?._id,
    }),
  });
  res.json({ puc });
};

exports.getFitnessInfo = async (req, res) => {
  const reg = req.body.registrationNumber.replace(/[\s-]/g, '').toUpperCase();
  const fitness = await runTrackedLookup({
    req,
    serviceType: 'fitness',
    searchType: 'vehicle',
    query: reg,
    providerCode: 'vahan_fitness',
    executor: () => lookupFitness({
      registrationNumber: reg,
      consent: req.body.consent,
      requestId: req.requestId,
      userId: req.user?._id,
    }),
  });
  res.json({ fitness });
};

exports.getDrivingLicence = async (req, res) => {
  const dl = req.body.licenceNumber.replace(/[\s-]/g, '').toUpperCase();
  const licence = await runTrackedLookup({
    req,
    serviceType: 'driving_licence',
    searchType: 'licence',
    query: dl,
    providerCode: 'sarathi_dl',
    executor: () => lookupDrivingLicence({
      licenceNumber: dl,
      dateOfBirth: req.body.dateOfBirth,
      consent: req.body.consent,
      requestId: req.requestId,
      userId: req.user?._id,
    }),
  });
  res.json({ licence });
};

exports.getVehicleHistory = async (req, res) => {
  const reg = req.body.registrationNumber.replace(/[\s-]/g, '').toUpperCase();
  const history = await runTrackedLookup({
    req,
    serviceType: 'vehicle_history',
    searchType: 'vehicle',
    query: reg,
    providerCode: 'vehicle_history',
    executor: () => lookupVehicleHistory({
      registrationNumber: reg,
      consent: req.body.consent,
      requestId: req.requestId,
      userId: req.user?._id,
    }),
  });
  res.json({ history });
};

exports.getFastagInfo = async (req, res) => {
  const identifier = String(req.body.vehicleNumber || req.body.tagId || '').replace(/[\s-]/g, '').toUpperCase();
  const fastag = await runTrackedLookup({
    req,
    serviceType: 'fastag',
    searchType: 'fastag',
    query: identifier,
    providerCode: 'netc_fastag',
    executor: () => lookupFastag({
      vehicleNumber: req.body.vehicleNumber,
      tagId: req.body.tagId,
      consent: req.body.consent,
      requestId: req.requestId,
      userId: req.user?._id,
    }),
  });
  res.json({ fastag });
};

