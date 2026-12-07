require('dotenv').config();
const mongoose = require('mongoose');
const config = require('../config/env');

const models = [
  require('../models/User'),
  require('../models/Vehicle'),
  require('../models/VehicleSearch'),
  require('../models/Challan'),
  require('../models/Case'),
  require('../models/Service'),
  require('../models/ServiceOrder'),
  require('../models/Payment'),
  require('../models/Refund'),
  require('../models/Agent'),
  require('../models/AgentCustomer'),
  require('../models/AgentWallet'),
  require('../models/Commission'),
  require('../models/APIProvider'),
  require('../models/APIRequestLog'),
  require('../models/SupportTicket'),
  require('../models/SiteContent'),
  require('../models/SystemSetting'),
  require('../models/Notification'),
  require('../models/Lead'),
  require('../models/AuditLog'),
  require('../models/WebhookEvent'),
];

async function main() {
  if (!config.mongoUri) throw new Error('Set MONGODB_URI before creating indexes.');
  await mongoose.connect(config.mongoUri);
  for (const model of models) {
    await model.createIndexes();
    console.log(`[indexes] ${model.modelName}: ${model.schema.indexes().length} index definitions applied.`);
  }
}

main().catch((error) => {
  console.error('[indexes:create]', error.message);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState) await mongoose.disconnect();
});
