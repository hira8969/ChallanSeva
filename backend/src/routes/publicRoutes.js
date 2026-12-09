const express = require('express');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const multer = require('multer');
const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const Challan = require('../models/Challan');
const Service = require('../models/Service');
const SiteContent = require('../models/SiteContent');
const VehicleSearch = require('../models/VehicleSearch');
const { requireDatabase } = require('../config/db');
const config = require('../config/env');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { optionalAuth } = require('../middleware/auth');
const { lookupLimiter, contactLimiter } = require('../middleware/rateLimiters');
const provider = require('../services/challanProvider');
const { getOfficialPaymentChannel } = require('../integrations/challanPaymentAdapter');
const { privateUploadDirectory, uploadToCloudinary } = require('../services/storageService');
const { DEFAULT_SERVICES } = require('../services/catalogSeedService');
const { verifyUploadedFileSignature, safeDownloadFilename } = require('../utils/fileSecurity');

const router = express.Router();

const permittedFiles = new Map([
  ['.pdf', ['application/pdf']],
  ['.jpg', ['image/jpeg']],
  ['.jpeg', ['image/jpeg']],
  ['.png', ['image/png']],
]);

const contactUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, privateUploadDirectory),
    filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!permittedFiles.get(extension)?.includes(file.mimetype)) {
      return callback(new AppError(400, 'FILE_TYPE_NOT_ALLOWED', 'Upload a PDF, JPG, or PNG document.'));
    }
    return callback(null, true);
  },
});

const normalizeSearchType = (value) => (['vehicle', 'licence', 'challan'].includes(value) ? value : '');
const normalizePhone = (value) => String(value || '').replace(/[\s()-]/g, '');

router.get('/config', (_req, res) => {
  res.json({
    brand: 'CHALAN SEVA.org',
    tagline: 'Your Vehicle. Your Information. One Platform.',
    isGovernmentSite: false,
    supportEmail: config.supportEmail,
    supportPhone: config.supportPhone,
    whatsappNumber: config.whatsappNumber,
    challanLookupEnabled: config.challanProviderAuthorized && Boolean(config.challanApiUrl && config.challanApiKey),
    vehicleLookupEnabled: config.vehicleProviderAuthorized && Boolean(config.vehicleApiUrl && config.vehicleApiKey),
    apiSetuTaxEnabled: config.apiSetuTaxReceiptAuthorized && Boolean(config.apiSetuBaseUrl && config.apiSetuApiKey),
    insuranceLookupEnabled: (config.insuranceProviderAuthorized || config.vehicleProviderAuthorized) && Boolean(config.insuranceApiUrl || config.vehicleApiUrl),
    pucLookupEnabled: (config.pucProviderAuthorized || config.vehicleProviderAuthorized) && Boolean(config.pucApiUrl || config.vehicleApiUrl),
    fitnessLookupEnabled: (config.fitnessProviderAuthorized || config.vehicleProviderAuthorized) && Boolean(config.fitnessApiUrl || config.vehicleApiUrl),
    dlLookupEnabled: config.dlProviderAuthorized && Boolean(config.dlApiUrl && config.dlApiKey),
    fastagLookupEnabled: config.fastagProviderAuthorized && Boolean(config.fastagApiUrl && config.fastagApiKey),
    paymentsEnabled: config.paymentConfigured,
    paymentGateway: config.paymentGateway,
    serviceFees: config.serviceFees,
    razorpayKeyId: config.razorpayConfigured ? config.razorpayKeyId : '',
    cashfreeEnabled: config.cashfreeConfigured,
    otpEnabled: config.smsConfigured,
    emailEnabled: config.emailConfigured,
  });
});

router.get('/services', asyncHandler(async (_req, res) => {
  if (mongoose.connection.readyState === 1) {
    const services = await Service.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
    if (services.length) return res.json({ services });
  }
  return res.json({ services: DEFAULT_SERVICES });
}));

router.get('/content', asyncHandler(async (_req, res) => {
  if (mongoose.connection.readyState !== 1) return res.json({ items: [] });
  const items = await SiteContent.find({ isActive: true }).sort({ updatedAt: -1 }).lean();
  return res.json({ items });
}));

router.post('/contact', contactLimiter, requireDatabase, contactUpload.single('file'), asyncHandler(async (req, res) => {
  try {
    const { name, mobile, email, subject, vehicleNumber, challanNumber, message } = req.body || {};
    const phone = normalizePhone(mobile);
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Enter your name.');
    }
    if (!/^\+?[0-9]{10,15}$/.test(phone)) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid mobile number.');
    if (email && (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid email address.');
    }
    if (typeof message !== 'string' || message.trim().length < 10 || message.trim().length > 3000) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Tell us how we can help (at least 10 characters).');
    }

    if (req.file && !(await verifyUploadedFileSignature(req.file))) {
      throw new AppError(400, 'INVALID_FILE_SIGNATURE', 'The uploaded file content does not match an allowed PDF, JPG, or PNG document.');
    }

    let cloudAsset = null;
    if (req.file && config.cloudinaryConfigured) {
      cloudAsset = await uploadToCloudinary({ filePath: req.file.path, originalName: req.file.originalname, folder: 'chalanseva/enquiries' }).catch(() => null);
    }

    const safeAttachmentName = req.file ? safeDownloadFilename(req.file.originalname) : undefined;
    const lead = await Lead.create({
      name: name.trim(),
      mobile: phone,
      email: email?.trim().toLowerCase(),
      subject: typeof subject === 'string' ? subject.trim().slice(0, 100) : 'General',
      service: typeof subject === 'string' ? subject.trim().slice(0, 100) : 'General',
      vehicleNumber: typeof vehicleNumber === 'string' ? vehicleNumber.trim().toUpperCase().slice(0, 20) : undefined,
      challanNumber: typeof challanNumber === 'string' ? challanNumber.trim().slice(0, 80) : undefined,
      attachment: req.file ? {
        originalName: safeAttachmentName,
        storedName: req.file.filename,
        contentType: req.file.mimetype,
        size: req.file.size,
        cloudinaryUrl: cloudAsset?.secureUrl,
      } : undefined,
      message: message.trim(),
      source: 'contact_form',
    });
    res.status(201).json({ id: lead._id, message: 'Enquiry received. Our support team will follow up.' });
  } catch (error) {
    if (req.file) await fs.promises.unlink(req.file.path).catch(() => {});
    throw error;
  }
}));

router.post('/challans/search', lookupLimiter, requireDatabase, optionalAuth, asyncHandler(async (req, res) => {
  const searchType = normalizeSearchType(req.body?.searchType);
  const query = typeof req.body?.query === 'string' ? req.body.query.replace(/[\s-]/g, '').toUpperCase() : '';
  const state = typeof req.body?.state === 'string' ? req.body.state.trim().slice(0, 40) : '';
  const mobile = normalizePhone(req.body?.mobile);
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const startedAt = Date.now();

  if (!searchType) throw new AppError(400, 'VALIDATION_ERROR', 'Choose a vehicle, licence, or challan number.');
  if (!/^[A-Z0-9]{5,30}$/.test(query)) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid number using 5 to 30 letters or digits.');
  if (!/^\+?[0-9]{10,15}$/.test(mobile)) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid mobile number so we can assist you.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid email address.');

  try {
    const records = await provider.lookup({
      searchType,
      query,
      state,
      requestId: req.requestId,
      userId: req.user?._id,
    });

    if (req.user && searchType === 'vehicle') {
      await Promise.all(records.map((record) => Challan.findOneAndUpdate(
        { owner: req.user._id, challanNumber: record.challanNumber },
        { $set: { ...record, owner: req.user._id } },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
      )));
    }

    await Promise.all([
      VehicleSearch.create({
        user: req.user?._id,
        serviceType: 'challan',
        searchType,
        query,
        state: state || undefined,
        consentGiven: true,
        consentAt: new Date(),
        providerCode: 'echallan_lookup',
        status: records.length ? 'success' : 'empty',
        resultCount: records.length,
        responseTimeMs: Date.now() - startedAt,
        ipAddress: req.ip,
      }),
      Lead.create({
        name: req.user?.name || 'Challan lookup request',
        mobile,
        email: email || undefined,
        subject: 'Challan Check',
        service: 'Challan Check',
        vehicleNumber: searchType === 'vehicle' ? query : undefined,
        challanNumber: searchType === 'challan' ? query : undefined,
        message: `Authorized challan lookup requested using ${searchType}.`,
        source: 'challan_search',
      }),
    ]);

    res.json({ mode: 'live', records, query, searchType, retrievedAt: new Date().toISOString() });
  } catch (error) {
    await VehicleSearch.create({
      user: req.user?._id,
      serviceType: 'challan',
      searchType,
      query,
      state: state || undefined,
      consentGiven: true,
      consentAt: new Date(),
      providerCode: 'echallan_lookup',
      status: error.statusCode === 503 ? 'unavailable' : 'error',
      errorCode: error.code,
      responseTimeMs: Date.now() - startedAt,
      ipAddress: req.ip,
    }).catch(() => {});
    throw error;
  }
}));

router.post('/challans/payment-channel', lookupLimiter, asyncHandler(async (req, res) => {
  const { challanNumber, vehicleNumber, state } = req.body || {};
  const channel = await getOfficialPaymentChannel({ challanNumber, vehicleNumber, state });
  res.json(channel);
}));

module.exports = router;
