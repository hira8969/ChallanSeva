const express = require('express');
const { optionalAuth } = require('../middleware/auth');
const { lookupLimiter } = require('../middleware/rateLimiters');
const asyncHandler = require('../utils/asyncHandler');
const ctrl = require('../controllers/universalVehicleController');

const router = express.Router();

router.post('/otp/request', lookupLimiter, optionalAuth, asyncHandler(ctrl.requestOtpForLookup));
router.post('/otp/verify', lookupLimiter, optionalAuth, asyncHandler(ctrl.verifyOtpForLookup));
router.post('/otp/firebase-verify', lookupLimiter, optionalAuth, asyncHandler(ctrl.verifyFirebaseOtpForLookup));
router.post('/lookup', lookupLimiter, optionalAuth, asyncHandler(ctrl.lookupUniversalVehicle));
router.get('/:registrationNumber', lookupLimiter, optionalAuth, asyncHandler(ctrl.getVehicleByRegistration));
router.post('/:registrationNumber/challans', lookupLimiter, optionalAuth, asyncHandler(ctrl.checkVehicleChallans));
router.post('/:registrationNumber/insurance', lookupLimiter, optionalAuth, asyncHandler(ctrl.checkVehicleInsurance));
router.post('/:registrationNumber/puc', lookupLimiter, optionalAuth, asyncHandler(ctrl.checkVehiclePuc));
router.post('/:registrationNumber/fitness', lookupLimiter, optionalAuth, asyncHandler(ctrl.checkVehicleFitness));
router.post('/:registrationNumber/tax', lookupLimiter, optionalAuth, asyncHandler(ctrl.checkVehicleTax));
router.post('/:registrationNumber/fastag', lookupLimiter, optionalAuth, asyncHandler(ctrl.checkVehicleFastag));
router.get('/:registrationNumber/report', lookupLimiter, optionalAuth, asyncHandler(ctrl.getVehicleReport));

module.exports = router;

