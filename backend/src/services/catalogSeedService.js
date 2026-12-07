const Service = require('../models/Service');
const APIProvider = require('../models/APIProvider');
const SystemSetting = require('../models/SystemSetting');
const SiteContent = require('../models/SiteContent');

const DEFAULT_SERVICES = [
  { key: 'rc_verification', name: 'Vehicle RC Verification', category: 'vehicle', description: 'Verify vehicle registration status, class, maker/model, fuel type, and validity dates from authorized sources.', priceRupees: 49, gstPercent: 18, commissionRatePercent: 15, providerCode: 'vahan_rc_details', slaText: 'Instant via authorized API', sortOrder: 1 },
  { key: 'challan_assistance', name: 'Traffic Challan Resolution Assistance', category: 'challan', description: 'Guided e-Challan inspection, official portal settlement assistance, and status tracking.', priceRupees: 499, gstPercent: 18, commissionRatePercent: 15, providerCode: 'echallan_lookup', slaText: '24-48 hours desk review', sortOrder: 2 },
  { key: 'legal_consultation', name: 'Traffic Legal Consultation & Contestation', category: 'legal', description: 'Dedicated legal advisory for wrong challans, Virtual Court filings, and Lok Adalat guidance.', priceRupees: 999, gstPercent: 18, commissionRatePercent: 15, providerCode: 'echallan_lookup', slaText: 'Same-day legal callback', sortOrder: 3 },
  { key: 'tax_receipt_check', name: 'Vehicle Tax Receipt Verification', category: 'rto', description: 'Verify road tax receipt status through the dedicated API Setu Vehicle Tax Receipt integration.', priceRupees: 49, gstPercent: 18, commissionRatePercent: 12, providerCode: 'api_setu_tax_receipt', slaText: 'Instant when authorized', sortOrder: 4 },
  { key: 'insurance_check', name: 'Motor Insurance Status Check', category: 'vehicle', description: 'Verify third-party/comprehensive motor insurance policy expiry and insurer details.', priceRupees: 29, gstPercent: 18, commissionRatePercent: 12, providerCode: 'vahan_insurance', slaText: 'Instant via authorized API', sortOrder: 5 },
  { key: 'puc_check', name: 'PUC Certificate Verification', category: 'vehicle', description: 'Check Pollution Under Control (PUCC) certificate status and expiry date.', priceRupees: 29, gstPercent: 18, commissionRatePercent: 12, providerCode: 'vahan_puc', slaText: 'Instant via authorized API', sortOrder: 6 },
  { key: 'fitness_check', name: 'Fitness Certificate Check', category: 'rto', description: 'Check commercial or private vehicle fitness validity and RTO authority records.', priceRupees: 49, gstPercent: 18, commissionRatePercent: 12, providerCode: 'vahan_fitness', slaText: 'Instant via authorized API', sortOrder: 7 },
  { key: 'dl_assistance', name: 'Driving Licence Verification & Assistance', category: 'rto', description: 'Verify driving licence status or request renewal/duplicate RTO assistance.', priceRupees: 299, gstPercent: 18, commissionRatePercent: 12, providerCode: 'sarathi_dl', slaText: '1-2 business days', sortOrder: 8 },
  { key: 'vehicle_history', name: 'Comprehensive Vehicle History Report', category: 'vehicle', description: 'Pre-owned vehicle check covering RC status, blacklist flags, hypothecation, and challan history.', priceRupees: 199, gstPercent: 18, commissionRatePercent: 18, providerCode: 'vehicle_history', slaText: 'Instant report when enabled', sortOrder: 9 },
  { key: 'fastag_assistance', name: 'FASTag Status & Blacklist Resolution', category: 'fastag', description: 'Check NETC FASTag active/blacklist status and resolve KYC/tag issues.', priceRupees: 99, gstPercent: 18, commissionRatePercent: 15, providerCode: 'netc_fastag', slaText: 'Within 24 hours', sortOrder: 10 },
];

const DEFAULT_PROVIDERS = [
  { code: 'vahan_vehicle_info', name: 'VAHAN Vehicle Registration Provider', category: 'rc_vehicle', isEnabled: false, isAuthorized: false, notes: 'Requires contracted RC/VAHAN provider credentials.' },
  { code: 'vahan_rc_details', name: 'Authorized RC Verification Gateway', category: 'rc_vehicle', isEnabled: false, isAuthorized: false, notes: 'Suppresses sensitive personal data unless authorized.' },
  { code: 'echallan_lookup', name: 'Authorized e-Challan Lookup Provider', category: 'challan', isEnabled: false, isAuthorized: false, notes: 'Multi-state traffic challan discovery adapter.' },
  { code: 'api_setu_tax_receipt', name: 'API Setu Vehicle Tax Receipt API', category: 'tax_receipt', isEnabled: false, isAuthorized: false, notes: 'Strictly scoped to Vehicle Tax Receipt verification only.' },
  { code: 'vahan_insurance', name: 'Authorized Motor Insurance Verification', category: 'insurance', isEnabled: false, isAuthorized: false, notes: 'Policy validity & insurer verification.' },
  { code: 'vahan_puc', name: 'Authorized PUCC Verification Service', category: 'puc', isEnabled: false, isAuthorized: false, notes: 'Emission certificate validity check.' },
  { code: 'vahan_fitness', name: 'Vehicle Fitness Certificate Provider', category: 'fitness', isEnabled: false, isAuthorized: false, notes: 'Commercial & 15-year fitness validity.' },
  { code: 'sarathi_dl', name: 'Sarathi / Driving Licence Provider', category: 'driving_licence', isEnabled: false, isAuthorized: false, notes: 'DL validity & class verification.' },
  { code: 'netc_fastag', name: 'NETC FASTag Status Adapter', category: 'fastag', isEnabled: false, isAuthorized: false, notes: 'Tag status & issuer lookup.' },
];

const DEFAULT_SETTINGS = [
  { key: 'platform_name', value: 'CHALAN SEVA.org', category: 'general', description: 'Public platform brand name', isPublic: true },
  { key: 'platform_tagline', value: 'Your Vehicle. Your Information. One Platform.', category: 'general', description: 'Brand tagline', isPublic: true },
  { key: 'default_agent_commission_percent', value: 12, category: 'agents', description: 'Default commission percentage for new approved agents', isPublic: false },
  { key: 'maintenance_banner_enabled', value: false, category: 'general', description: 'Show top operational notice banner', isPublic: true },
];

const DEFAULT_CONTENT = [
  {
    key: 'hero_announcement',
    section: 'announcement',
    title: 'Independent Vehicle Information & Challan Platform',
    subtitle: 'CHALAN SEVA.org is a private automotive technology platform, not a government authority.',
    body: 'Authorized API integrations are used wherever enabled; official Parivahan & Virtual Court records remain authoritative.',
    isActive: true,
  },
];

async function ensureDefaultCatalog() {
  await Promise.all([
    ...DEFAULT_SERVICES.map((svc) => Service.updateOne({ key: svc.key }, { $setOnInsert: svc }, { upsert: true })),
    ...DEFAULT_PROVIDERS.map((prov) => APIProvider.updateOne({ code: prov.code }, { $setOnInsert: prov }, { upsert: true })),
    ...DEFAULT_SETTINGS.map((setting) => SystemSetting.updateOne({ key: setting.key }, { $setOnInsert: setting }, { upsert: true })),
    ...DEFAULT_CONTENT.map((content) => SiteContent.updateOne({ key: content.key }, { $setOnInsert: content }, { upsert: true })),
  ]);
}

module.exports = { ensureDefaultCatalog, DEFAULT_SERVICES, DEFAULT_PROVIDERS };

