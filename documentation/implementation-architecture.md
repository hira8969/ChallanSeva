# CHALAN SEVA — Implementation Architecture

**Brand:** CHALAN SEVA  
**Tagline:** *"Your Vehicle. Your Information. One Platform."*

## Workspace Structure

| Path | Responsibility |
|---|---|
| `frontend-app/` | React 19 + Vite 8 + React Router 7 + Redux Toolkit + Framer Motion + External CSS web application |
| `backend/` | Node.js + Express 5 + Mongoose 9 REST API, JWT + Refresh Token sessions, Zod validation, RBAC, NoSQL sanitization, modular API adapters |
| `mobile/` | Expo React Native customer app consuming the shared `/api/*` backend contract |
| `documentation/` | Reference audit and architecture documentation |

## Frontend Architecture (`frontend-app/src/`)

- `styles/` — `tokens.css`, `reset.css`, `global.css` (Pure external CSS; zero Tailwind CSS, zero Bootstrap, zero inline CSS)
- `assets/` — Brand logo (`BrandLogo.jsx`, renders `public/logochallanseva.PNG`) and connected automotive telemetry artwork (`HeroIllustration.jsx`)
- `store/` — Redux Toolkit store (`authSlice.js`, `configSlice.js`)
- `layouts/` — `MainLayout` (public sticky navbar, mobile action bar, footer) and `DashboardLayout` (Customer, Agent Partner, Enterprise Admin)
- `components/` — `Navbar` (with dropdown menus), `Footer`, `HeroPlateSearch` (IND plate input), `ChallanForm`, `CaseForm`, `ServiceLookupCard`, `Feedback`
- `pages/` — All 19 customer pages, Auth pages (password, OTP, forgot/reset, agent partner registration), Customer Portal, Agent Partner Portal, and Enterprise Admin Dashboard (all 14 modules)

## Backend Architecture (`backend/src/`)

- `config/` — `env.js`, `db.js`
- `controllers/` — `vehicleServiceController.js`
- `integrations/` — `centralApiService.js` (retries, timeout, rate limiting, `APIRequestLog`), `vehicleRegistrationAdapter.js`, `rcDetailsAdapter.js`, `challanLookupAdapter.js`, `challanPaymentAdapter.js`, `apiSetuTaxAdapter.js` (strictly scoped to tax receipt verification), `insuranceAdapter.js`, `pucAdapter.js`, `fitnessAdapter.js`, `drivingLicenceAdapter.js`, `vehicleHistoryAdapter.js`, `fastagAdapter.js`, `rtoDirectory.js`
- `models/` — `User`, `Vehicle`, `VehicleSearch`, `Challan`, `Case`, `Service`, `ServiceOrder`, `Payment`, `Refund`, `Agent`, `AgentCustomer`, `AgentWallet`, `Commission`, `APIProvider`, `APIRequestLog`, `SupportTicket`, `SiteContent`, `SystemSetting`, `Notification`, `Lead`, `AuditLog`, `WebhookEvent`
- `routes/` — `publicRoutes`, `authRoutes`, `vehicleRoutes`, `vehicleServiceRoutes`, `challanRoutes`, `caseRoutes`, `orderRoutes`, `paymentRoutes`, `supportRoutes`, `notificationRoutes`, `agentRoutes`, `adminRoutes`
- `services/` — `challanProvider`, `paymentGateway` (Razorpay & Cashfree), `storageService` (Cloudinary + private local fallback), `notifications` (in-app + email/SMS hooks), `authTokenService`, `catalogSeedService`
- `middleware/` — `auth`, `errorHandler`, `requestContext`, `sanitize`, `validate`, `rateLimiters`
- `validators/` — Zod schemas (`schemas.js`)
- `jobs/` & `templates/` — `cleanupJob.js`, `receiptTemplate.js`

## Verification Commands

```powershell
# Backend tests
cd D:\vehicle-platform\backend
npm test

# Frontend lint & production build
cd D:\vehicle-platform\frontend-app
npm run lint
npm run build
```
