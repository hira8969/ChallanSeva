const express = require('express');
const { requireDatabase } = require('../config/db');
const { optionalAuth, requireAuth } = require('../middleware/auth');
const { lookupLimiter } = require('../middleware/rateLimiters');
const { validate } = require('../middleware/validate');
const { vehicleLookupSchema, dlLookupSchema, fastagLookupSchema } = require('../validators/schemas');
const asyncHandler = require('../utils/asyncHandler');
const ctrl = require('../controllers/vehicleServiceController');

const router = express.Router();

router.get('/rto', ctrl.searchRto);
router.get('/history', requireDatabase, requireAuth, asyncHandler(ctrl.getSearchHistory));
router.post('/vehicle-info', lookupLimiter, requireDatabase, optionalAuth, validate(vehicleLookupSchema), asyncHandler(ctrl.getVehicleInfo));
router.post('/rc-details', lookupLimiter, requireDatabase, optionalAuth, validate(vehicleLookupSchema), asyncHandler(ctrl.getRcDetails));
router.post('/tax-receipt', lookupLimiter, requireDatabase, optionalAuth, validate(vehicleLookupSchema), asyncHandler(ctrl.verifyTaxReceipt));
router.post('/insurance', lookupLimiter, requireDatabase, optionalAuth, validate(vehicleLookupSchema), asyncHandler(ctrl.getInsuranceInfo));
router.post('/puc', lookupLimiter, requireDatabase, optionalAuth, validate(vehicleLookupSchema), asyncHandler(ctrl.getPucInfo));
router.post('/fitness', lookupLimiter, requireDatabase, optionalAuth, validate(vehicleLookupSchema), asyncHandler(ctrl.getFitnessInfo));
router.post('/driving-licence', lookupLimiter, requireDatabase, optionalAuth, validate(dlLookupSchema), asyncHandler(ctrl.getDrivingLicence));
router.post('/vehicle-history', lookupLimiter, requireDatabase, optionalAuth, validate(vehicleLookupSchema), asyncHandler(ctrl.getVehicleHistory));
router.post('/fastag', lookupLimiter, requireDatabase, optionalAuth, validate(fastagLookupSchema), asyncHandler(ctrl.getFastagInfo));

module.exports = router;
