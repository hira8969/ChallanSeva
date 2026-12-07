# ChallanSEVA.org

Premium, responsive Indian legal-tech platform for **traffic-challan checking and legal assistance**.
ChallanSEVA.org is an **independent private platform** — it is **not** a government website and is not
affiliated with any police/transport department, court, Virtual Court or Lok Adalat.

Stack: **React (CRA + Tailwind + shadcn/ui)** · **FastAPI** · **MongoDB**.

---

## 1. How to run locally

Backend and frontend are managed by `supervisor` in this environment.

```bash
# Backend (FastAPI on :8001)
cd backend && pip install -r requirements.txt
sudo supervisorctl restart backend

# Frontend (CRA on :3000)
cd frontend && yarn install
sudo supervisorctl restart frontend
```

- Frontend calls the backend via `REACT_APP_BACKEND_URL` (all routes are prefixed with `/api`).
- Backend connects to MongoDB via `MONGO_URL` + `DB_NAME`.

## 2. Environment variables

**backend/.env**

| Variable | Purpose |
|---|---|
| `MONGO_URL`, `DB_NAME` | MongoDB connection (do not change) |
| `CORS_ORIGINS` | Comma-separated allowed origins (set explicit origins in production) |
| `JWT_SECRET` | Secret for signing admin JWTs |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Seeded Super Admin account |
| `WHATSAPP_BUSINESS_NUMBER` | Number used for `wa.me` deep links (frontend-visible) |
| `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_WEBHOOK_URL` | WhatsApp Cloud API (leave blank for mock mode) |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay (leave blank for demo mode) |
| `CHALLAN_API_URL`, `CHALLAN_API_KEY` | Authorized challan data source (leave blank → demo/unavailable) |
| `SUPPORT_EMAIL`, `SUPPORT_PHONE` | Displayed contact info |

Never commit real secrets. The frontend only ever receives the **public** Razorpay key id (via `/api/config`).

## 3. WhatsApp setup

1. Create a Meta WhatsApp Business app and get the Phone Number ID, Business Account ID, a permanent Access Token, and choose a Verify Token.
2. Set the corresponding `WHATSAPP_*` env vars and restart the backend.
3. Configure the webhook in Meta to point to `https://<your-domain>/api/whatsapp/webhook` using your `WHATSAPP_VERIFY_TOKEN`.
   - `GET /api/whatsapp/webhook` performs verification (echoes `hub.challenge`).
   - `POST /api/whatsapp/webhook` receives inbound messages and creates lightweight leads.
4. Until tokens are set, `WhatsAppService` runs in **mock/logging mode**; the floating button and page-specific deep links (`wa.me`) work regardless.

## 4. Razorpay setup

1. Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`, restart the backend.
2. Flow: service selection → `POST /api/payment/create-order` → Razorpay Checkout → `POST /api/payment/verify` (HMAC signature check) → receipt.
3. With no keys, the app runs in **demo mode** (simulated order + auto-verify). Professional/service fees are always kept **separate** from government challan amounts.

## 5. Database setup

MongoDB is used. Collections: `users`, `leads`, `payments`, `documents`, `login_attempts`.
Indexes and the Super Admin account are created automatically on backend startup.

## 6. Challan API integration

`backend/challan_service.py` is the integration abstraction. When `CHALLAN_API_URL` + `CHALLAN_API_KEY`
are set, `lookup()` calls the authorized API. Otherwise it returns clearly-marked **demo** records for
sample inputs (`OD02AB1234`, `MH02CD5678`) and an **unavailable** response (routing to support) for
everything else. We never scrape or bypass government systems.

## 7. Admin login

- URL: `/admin` → redirects to `/admin/dashboard` on success.
- Default Super Admin: set via `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
- Roles: `super_admin`, `admin`, `support_agent`, `legal_team`. Admin API routes require a valid JWT (httpOnly cookie).

## 8. Deployment

- Serve the frontend build behind the same domain; proxy `/api/*` to the FastAPI backend.
- Set `CORS_ORIGINS` to explicit origins. Cookies are `Secure` + `SameSite=None` (HTTPS required).

## 9. SEO configuration

- Per-page `<title>`, meta description, canonical, Open Graph / Twitter tags via the `Seo` component.
- JSON-LD: Organization, WebSite, Service, FAQPage, ContactPage, BreadcrumbList.
- Semantic HTML, alt text, accessible forms, breadcrumbs, internal linking.

## 10. Sitemap generation

- `public/sitemap.xml` and `public/robots.txt` are served statically (admin + challan-details disallowed).
- Update `sitemap.xml` when adding new public routes.
