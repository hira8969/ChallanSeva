# ChallanSEVA reference audit and application proposal

**Reference:** <https://justice-hub-138.preview.emergentagent.com/>  
**Inspected:** 5 December 2026  
**Purpose:** Review the accessible reference experience and the existing workspace before changing application code.

## 1. Inspection scope and limits

I opened the reference in Edge and inspected it at desktop and mobile widths. I checked the homepage document width at 390, 768, 1024, and 1440 pixels and inspected mobile layouts on Services and Check Challan. The homepage had no horizontal overflow at those widths. I clicked the desktop navigation, homepage calls to action, mobile menu and bottom action, challan tabs and state selector, FAQ categories and questions, contact subject selector, legal consultation dialog, footer policy links, and the no-result challan link. Empty challan, contact, and payment submissions showed validation messages and made no API request.

I did not submit a valid challan lookup or contact request, initiate a payment, follow external WhatsApp/email/phone links, or attempt an admin sign-in. A valid lookup/contact request could create a real record, and payment would affect an external service. The admin dashboard requires authentication; I did not bypass it or use credentials. Its unauthenticated route returned to the admin login.

The page descriptions below distinguish what was visible in the browser from conditional screens only described by the local source. Where a screen needed real lookup data or authentication, it is marked as unverified.

## 2. Reference audit — observed pages and behavior

| Page | Observed layout and contents | Access |
|---|---|---|
| Home `/` | Shared notice and header; two-column hero with headline, primary and secondary CTAs, and a quick vehicle-search card; four trust cards; four-step process; six featured service cards; five trust/value cards; final challan CTA; shared footer. | Public |
| Check Challan `/check-challan` | Breadcrumb, heading, and centered search card with Vehicle No., Licence, and Challan No. tabs. Fields include the selected identifier, state selector (11 options), mobile number, and optional email. A demo-fill control populates `OD02AB1234` and a sample mobile number. A private-platform/data-source note appears below. | Public |
| Challan Details `/challan-details` | Opening the route directly shows “No challan lookup yet” and a Check Challan link. A result page was not reached because that requires submitting a lookup. The local page source describes result and unavailable-data states, but those states were not confirmed in the live browser. | Public, but result state unverified |
| Services `/services` | Introductory hero followed by eight service cards: challan check, payment assistance, legal assistance, contestation, traffic-law guidance, Virtual Court guidance, Lok Adalat assistance, and corporate/fleet support. Cards link to Contact and Legal Assistance. Eligibility and no-guarantee notices are visible. | Public |
| About `/about` | Introductory statement, mission, vision, and values. It explains the service is independent and not a government authority. | Public |
| Legal Assistance `/legal-assistance` | Introductory hero; six guidance areas; eligibility/outcome disclaimer; Consult a Legal Professional and WhatsApp actions. The consultation action opens a dialog for name and mobile with a displayed ₹999 service fee. The dialog explicitly says payment is in demo mode and will simulate success because payment keys are not configured. I did not pay. | Public; payment not initiated |
| FAQ `/faq` | Seven category filters—General, Check Challan, Payment, Legal Assistance, Challan Contestation, Privacy, and Refunds—with single-expand questions. Each category and all 17 questions opened in the inspection. | Public |
| Contact `/contact` | Contact information and WhatsApp card beside a form. Fields: name, mobile, email, subject, optional vehicle and challan numbers, message, and an optional PDF/JPG/PNG attachment (shown as max 10 MB). Empty submission shows validation and does not send a request. | Public |
| Policies | Separate Privacy Policy, Terms & Conditions, Disclaimer, Refund & Cancellation Policy, Cookie Policy, and Service Delivery Policy pages. Footer links to each were followed successfully. | Public |
| Admin `/admin` | Standalone Admin Portal sign-in with email and password fields and a Back to website link. I did not submit it. | Sign-in page public; account required for access |
| Admin Dashboard `/admin/dashboard` | An unauthenticated visit returns to `/admin`. Dashboard contents were not inspected. | Requires authentication |
| Unknown route | 404 message and Back to Home link. | Public |

### Shared header and footer

- A narrow notice says ChallanSEVA.org is an independent private service and not a government website or affiliate.
- The sticky white header contains the logo, seven primary links (Home, Check Challan, Services, About Us, Legal Assistance, FAQ, Contact), an Admin link, and a Check Challan CTA. A thin saffron/white/green stripe sits below it.
- On mobile, the desktop links collapse behind a working menu button. Choosing a mobile link closes the menu. A fixed two-action bottom bar provides Check Challan and WhatsApp; a floating WhatsApp shortcut is also present.
- The footer uses five desktop columns for brand, quick links, services, legal links, and contact details. It repeats the non-affiliation/no-guarantee statement and policy links. The five social icons currently point to `#` placeholders rather than social profiles.

### Interaction notes

- All seven desktop navigation links and the homepage Check, Legal Assistance, View All Services, quick-search, and footer Check CTAs reached their expected routes. The six footer policy links also worked.
- The mobile menu opens, navigates, and closes; the fixed mobile Check Challan action navigates correctly.
- Each challan tab changes the field label and example. Choosing a state updates the selector. The demo-fill action only fills the form; no lookup was submitted.
- An empty challan submission displays “Please enter the required number.” An empty contact submission displays “Please fill name, mobile and message.” Neither made an API call.
- FAQ category changes and accordion expansion work. The legal consultation dialog opens and its Close button dismisses it. Clicking Pay with empty fields shows validation and makes no payment request.
- The sign-in form was left untouched because attempting credentials would create an authentication attempt. WhatsApp, email, and telephone targets were not opened externally.

### Challan result and payment states — not confirmed live

The public browser session did not produce a result record. The local `ChalanSeva/frontend` source contains conditional result cards with challan number, status, vehicle number, date/time, location, violation, legal section, and amount; it also contains “unavailable” support actions and a sample-data banner. Those are source-level descriptions, not live results verified in this audit.

The local source also contains Pay Challan and legal-assistance actions on a result card. They were not reachable without submitting a lookup. The legal-consultation dialog was reachable and exposed the demo-payment behavior described above.

## 3. Visual and responsive specification

### Color and type

| Use | Observed/source token |
|---|---|
| Primary navy | `#0B2D4A` |
| Navy hover/active | `#082136`, `#051624` |
| Saffron accent | `#EE7B1C` |
| Brand green | `#2E9D4E` |
| WhatsApp green | `#25D366` |
| Light section background | `#F4F7F9` |
| Subtle border | `#E2E8ED` |
| Main text | `#0F172A`; secondary `#334155`; muted `#66727D` |
| Fonts | Inter for body copy and Manrope for headings; both declared through Google Fonts |

The design uses a white canvas, navy buttons and headings, restrained orange/green accents, pale gray-blue section backgrounds, thin borders, modest shadows, and outline icons. Cards use roughly 8–10 px corners; buttons use roughly 8 px corners. There is no prominent gradient treatment.

### Spacing and breakpoints

- Main content is capped at Tailwind `max-w-7xl` (1280 px) with 16 px side padding on small screens, 24 px at `sm`, and 32 px at `lg`.
- The shared header is 64 px high; the top notice is about 30 px and the tricolor rule is 3 px.
- Hero vertical spacing is 56 px on small screens and 80 px from `sm`; general section spacing is about 64–80 px. The desktop hero becomes two columns at `lg`.
- At 390 px the mobile menu and fixed bottom bar are visible and content stacks into one column. At 768 px the menu remains collapsed while the bottom bar is hidden. At 1024 px the desktop navigation appears. No horizontal overflow was found at the inspected widths.

## 4. Authentication, dashboards, and data access

**Observed in the reference:** there is an Admin sign-in page. The customer-facing site does not expose customer sign-in, registration, password recovery, account settings, or a customer dashboard. No agent dashboard is linked or present in the public route map. No customer transaction-history or admin payment-management screen is exposed. The admin dashboard route requires a session.

**Local source only:** the separate `ChalanSeva` source includes an admin dashboard component for lead counts, lead search/status filtering, lead detail, status updates, agent-name assignment, internal notes, WhatsApp contact, and logout. It was not viewed in the live site because authentication is required. This source does not establish that those controls are available on the deployed reference.

The page copy says challan information comes from authorized sources and routes unavailable lookups to support. The live page also exposes sample values, and the consultation payment dialog explicitly describes a simulated payment. Production vehicle data and payments therefore need verified provider configuration and server-side payment verification before those workflows can be treated as live.

## 5. Existing workspace review

No application files were edited during the review. The `ChalanSeva` Git working tree was clean when inspected.

| Path | Existing contents | Relevance to the requested build |
|---|---|---|
| `frontend-app/` | React + Vite + Tailwind app. `src/App.jsx` is a static VehicleCare dashboard prototype with hardcoded metrics and navigation/module controls that do not perform actions. | Best starting point for the requested Vite frontend, but its current screens and data are prototype-only. |
| `backend/` | Node + Express server with `/` and `/api/health`; package dependencies include Mongoose, JWT, and bcrypt, but the server currently does not connect MongoDB or implement auth/business routes. | Best starting point for the requested Express API; the platform modules still need implementation. |
| `mobile/` | Empty directory. | React Native app has not been started. |
| `ChalanSeva/frontend/` | Separate React CRA app with the closest match to the live reference pages and visual system. | Useful as a behavior/design source; it is not the requested Vite app. Preserve it while deciding/migrating modules. |
| `ChalanSeva/backend/` | Separate FastAPI implementation with lead, challan lookup adapter, payment, upload, admin, and authentication routes. Its project notes describe sample/demo lookup/payment paths when integrations are unconfigured. | Existing behavior to review selectively; it is a different backend stack and should not be mistaken for the Express API. |
| `documentation/` | Empty before this audit. | Holds this review artifact. |

The workspace contains duplicate app roots and two different backend stacks. The proposed implementation below follows the technology choices in the request: extend `frontend-app/` and `backend/`, keep `ChalanSeva/` intact as a reference until a migration is explicitly underway, and build the mobile app under `mobile/`.

## 6. Proposed application page structure

Everything in this section is **proposed from the project requirements**. Customer, agent, case-tracking, reporting, and transaction-history screens were not observed in the reference.

| Area | Proposed route/screen | Access and purpose |
|---|---|---|
| Public | `/`, `/services`, `/about`, `/faq`, `/contact`, policy routes | Public marketing, guidance, contact, and legal information; retain the private-platform disclaimer. |
| Challan | `/check-challan`, `/challans/:challanId` | Search by supported identifier through an approved provider; show loading, empty, unavailable, error, and result states. Do not show sample records as production results. |
| Legal request | `/legal-assistance/request`, `/cases/:caseId/track` | Collect a consented assistance/dispute request and required evidence; issue a case reference and show status/timeline. Explain eligibility and never promise cancellation. |
| Authentication | `/auth/login`, `/auth/register`, `/auth/forgot-password` | Customer account access and recovery; role-specific protected routes. Registration and password recovery are additions, not reference features. |
| Customer portal | `/customer`, `/customer/vehicles`, `/customer/challans`, `/customer/cases`, `/customer/payments`, `/customer/notifications`, `/customer/profile` | Personal overview, saved vehicles, challans, case tracking, service-fee transactions/receipts, notifications, and profile. |
| Agent portal | `/agent`, `/agent/cases`, `/agent/cases/:caseId`, `/agent/customers`, `/agent/notifications` | Assigned work queue, case details/documents, customer contact, case updates, and notifications. Restrict access to assigned cases and allowed actions. |
| Admin portal | `/admin`, `/admin/customers`, `/admin/agents`, `/admin/cases`, `/admin/payments`, `/admin/transactions`, `/admin/reports`, `/admin/notifications`, `/admin/settings` | Role-protected operations, customer and agent management, assignment, payment reconciliation, audit history, and analytics. |
| React Native | Login, Home, Search, Challan Details, Cases, Transactions, Notifications, Profile | Mobile client for the same authenticated API and role permissions; reuse validation and status language. |

### Shared component hierarchy

- **Public shell:** disclaimer banner, responsive header, primary navigation, footer, floating WhatsApp/contact affordance, breadcrumbs, and mobile Check Challan action.
- **Search and challans:** validated search form, identifier tabs, state selector, result summary, challan record/status badge, official payment instructions, unavailable/error panels, and support CTA.
- **Cases:** legal request form, document uploader, consent/disclaimer block, case status badge, assignment indicator, timeline, and message history.
- **Operations:** role-specific sidebar, KPI cards, filters/search, paginated tables, detail drawer/page, status editor, assignment control, notes, confirmation dialog, and export/report controls.
- **System states:** loading skeletons, empty states, retryable errors, permission-denied screens, toasts, and accessible form errors.

## 7. Proposed architecture and functional requirements

### Stack boundaries

1. **Web:** React Router app in `frontend-app/` using its existing Vite and Tailwind setup. Keep API calls in a shared client/service layer and feature screens grouped by public, customer, agent, and admin areas.
2. **API:** extend `backend/src/server.js` into Express modules for configuration, routes, middleware, and services. Use Mongoose models and indexes for MongoDB Atlas. Keep credentials in environment configuration; never expose secrets in frontend code.
3. **Authentication:** JWT-based sessions with role-based authorization for customer, agent, and admin actions. Enforce permissions in Express middleware and at the resource/query level, especially for assigned cases and customer-owned records.
4. **Vehicle data:** an adapter boundary for a contracted/officially authorized provider. If unavailable or not configured, return an honest unavailable state; do not scrape government portals or fabricate production records.
5. **Cases and documents:** persist request/case state, assignment, status history, notes, consent, and audit events. Store uploads privately and authorize access per case.
6. **Payments:** create orders server-side with an approved gateway, verify signatures/webhooks server-side, make verification idempotent, and store a transaction/receipt. Keep government challan amounts separate from ChallanSEVA service fees. No demo auto-success in production.
7. **Mobile:** React Native client in `mobile/` calling the same API; do not duplicate business rules in the app.

### Required workflows

- **Challan lookup:** validate identifier/state/contact fields → call the approved provider → preserve request status and source timestamp → show results or a clear unavailable/error state → offer official payment guidance or legal assistance.
- **Dispute/legal support:** explain scope and eligibility → capture issue details and consent → accept permitted evidence → create a trackable case → assign an agent/legal reviewer → maintain a timestamped status history → notify the customer → close with recorded outcome and no guarantee of cancellation.
- **Payments:** show the service fee separately → create gateway order on the server → accept provider checkout → verify signed response/webhook on the server → store transaction and receipt → expose transaction history and reconciliation to authorized staff.
- **Operations:** admin manages customer/agent access and assignments; agents see only authorized work; both actions and case/payment state changes are auditable. Reports are computed from stored records, not UI constants.
- **Notifications:** record delivery/status for case updates, payment outcomes, and account events; send through configured providers only, with user preferences and delivery failures surfaced.
- **All screens:** validate inputs, enforce permission checks, and provide loading, empty, success, and error states. Do not use hardcoded demo records in production workflows.

## 8. Suggested implementation sequence after review

1. Confirm this page map and retain `frontend-app/` plus the Express `backend/` as the target roots.
2. Define API contracts, Mongoose models, role permissions, and integration interfaces before building screens that depend on them.
3. Establish the shared ChallanSEVA design tokens and public shell; build the reference-matched public pages.
4. Implement customer authentication, authorized-provider lookup, and case intake/tracking.
5. Add agent and admin workflows, payment verification, transaction history, notifications, and reports.
6. Add the React Native client against the same API.
7. Run the requested workflow tests, fix issues, and prepare environment-specific deployment steps. Production lookup and payment activation depend on approved provider/gateway credentials and configuration.

**Audit status:** prepared before the implementation began. At the time of the audit, no frontend, backend, mobile, or configuration code had been changed. The implementation and its current integration limits are documented in [`implementation-architecture.md`](implementation-architecture.md).
