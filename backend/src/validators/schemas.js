const { z } = require('zod');

const phoneRegex = /^\+?[0-9\s()-]{10,20}$/;
const vehicleRegex = /^[A-Za-z0-9\s-]{5,25}$/;
const strongPasswordSchema = z
  .string()
  .min(10, 'Use a password with at least 10 characters.')
  .max(128)
  .regex(/[a-z]/, 'Password must include at least one lowercase letter.')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
  .regex(/[0-9]/, 'Password must include at least one number.');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.').max(100),
  email: z.string().trim().email('Enter a valid email address.').max(254),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid mobile number.'),
  password: strongPasswordSchema,
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(254).optional(),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid mobile number.').optional(),
  password: z.string().min(1, 'Enter your password.').max(128),
}).refine((d) => Boolean(d.email || d.phone), { message: 'Enter your email or mobile number.' });

const otpRequestSchema = z.object({
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid mobile number.'),
  purpose: z.enum(['register', 'login', 'verify_phone', 'reset_password']).default('verify_phone'),
});

const otpVerifySchema = z.object({
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid mobile number.'),
  otp: z.string().trim().regex(/^[0-9]{6}$/, 'Enter the 6-digit OTP code.'),
  purpose: z.enum(['register', 'login', 'verify_phone', 'reset_password']).default('verify_phone'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(254),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(20, 'Reset token is invalid.').max(200),
  newPassword: strongPasswordSchema,
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid mobile number.').optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
});

const vehicleLookupSchema = z.object({
  registrationNumber: z.string().trim().regex(vehicleRegex, 'Enter a valid vehicle registration number.'),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid mobile number.').optional(),
  otpVerified: z.boolean().optional(),
  consent: z.literal(true, { errorMap: () => ({ message: 'Consent confirmation is required.' }) }),
  otp: z.string().trim().max(10).optional(),
  receiptNumber: z.string().trim().max(60).optional(),
  state: z.string().trim().max(40).optional(),
  chassisLast5: z.string().trim().max(10).optional(),
});

const dlLookupSchema = z.object({
  licenceNumber: z.string().trim().min(8, 'Enter a valid driving licence number.').max(30),
  dateOfBirth: z.string().trim().max(20).optional(),
  consent: z.literal(true, { errorMap: () => ({ message: 'Consent confirmation is required.' }) }),
});

const fastagLookupSchema = z.object({
  vehicleNumber: z.string().trim().max(25).optional(),
  tagId: z.string().trim().max(35).optional(),
  consent: z.literal(true, { errorMap: () => ({ message: 'Consent confirmation is required.' }) }),
}).refine((d) => Boolean(d.vehicleNumber || d.tagId), { message: 'Enter a vehicle number or FASTag ID.' });

const supportTicketSchema = z.object({
  category: z.enum(['challan', 'payment', 'refund', 'vehicle_data', 'account', 'agent_portal', 'other']).default('other'),
  subject: z.string().trim().min(4, 'Enter a ticket subject.').max(140),
  description: z.string().trim().min(10, 'Describe your issue in at least 10 characters.').max(4000),
  vehicleNumber: z.string().trim().max(20).optional(),
  challanNumber: z.string().trim().max(80).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
});

const agentRegisterSchema = z.object({
  name: z.string().trim().min(2, 'Enter contact person name.').max(100),
  email: z.string().trim().email('Enter a valid business email.').max(254),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid mobile number.'),
  password: strongPasswordSchema,
  businessName: z.string().trim().min(2, 'Enter business or agency name.').max(140),
  businessType: z.enum(['individual', 'fleet_agency', 'rto_consultant', 'dealership', 'legal_partner']).default('individual'),
  gstNumber: z.string().trim().max(20).optional(),
  panNumber: z.string().trim().max(12).optional(),
  city: z.string().trim().min(2, 'Enter city.').max(80),
  state: z.string().trim().min(2, 'Enter state.').max(80),
  address: z.string().trim().max(300).optional(),
});

module.exports = {
  registerSchema,
  loginSchema,
  otpRequestSchema,
  otpVerifySchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  profileUpdateSchema,
  vehicleLookupSchema,
  dlLookupSchema,
  fastagLookupSchema,
  supportTicketSchema,
  agentRegisterSchema,
  strongPasswordSchema,
};

