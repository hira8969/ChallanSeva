const config = require('../config/env');
const { lookupVehicleRegistration } = require('../integrations/vehicleRegistrationAdapter');
const { lookupRcDetails } = require('../integrations/rcDetailsAdapter');
const { MODULE_STATUSES, isDateExpired, runModuleLookup } = require('./serviceModuleHelper');

async function verifyVehicle({ registrationNumber, consent, otp, includeRcDetails = false, requestId, userId }) {
  const ready = config.vehicleProviderAuthorized && Boolean(config.vehicleApiUrl && config.vehicleApiKey);

  return runModuleLookup({
    moduleKey: 'vehicle_details',
    title: 'Vehicle Details',
    isAuthorized: config.vehicleProviderAuthorized,
    hasCredentials: ready,
    consent,
    notConnectedMessage: 'Authorized VAHAN / RC data provider is not connected yet. Configure VEHICLE_PROVIDER_AUTHORIZED and credentials to enable live RC verification.',
    dataSourceLabel: 'Authorized VAHAN / RC Provider',
    executor: async () => {
      if (includeRcDetails) {
        return lookupRcDetails({ registrationNumber, consent, otp, requestId, userId });
      }
      return lookupVehicleRegistration({ registrationNumber, consent, requestId, userId });
    },
    resolveSuccessStatus: (data) => (isDateExpired(data?.registrationValidity)
      ? MODULE_STATUSES.EXPIRED
      : MODULE_STATUSES.VERIFIED),
  });
}

module.exports = { verifyVehicle };

