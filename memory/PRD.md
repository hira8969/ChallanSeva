# ChallanSEVA.org — Product Requirements (PRD)

## Original problem statement
Build a production-quality, premium, responsive Indian legal-tech website for ChallanSEVA.org — a PRIVATE
traffic-challan legal-assistance platform (explicitly NOT a government site, no guaranteed outcomes, no fake
stats). 8 primary pages + legal pages, tabbed challan check with connectable API abstraction, professional
WhatsApp integration (deep links + Cloud API webhook architecture), Razorpay payment architecture, JWT admin
dashboard with role-based lead management, document upload, full SEO, accessibility and responsive design.

## Architecture / tasks done (June 2026)
- **Backend (FastAPI + MongoDB)**: `/api` routes for config, challan check (abstraction + demo/unavailable),
  leads + contact, document upload (ext + size validation, non-public storage), payments (Razorpay demo/live),
  admin stats/leads CRUD with notes + assignment, JWT auth (httpOnly cookies, bcrypt, brute-force lockout,
  roles, seeded super admin), WhatsApp Cloud API service + webhook (GET verify / POST receive, mock mode).
- **Frontend (React + Tailwind + shadcn/ui)**: sticky header w/ non-gov disclaimer bar + tricolor accent,
  5-column dark navy footer, floating WhatsApp button + mobile sticky bottom bar, real uploaded logo.
  Pages: Home, Check Challan (3 tabs), Challan Details, Services (8), About, Legal Assistance (6 + disclaimer),
  FAQ (categorized accordion), Contact (form + upload), 6 legal pages, Admin login + dashboard.
- **SEO**: per-page meta/canonical/OG/Twitter via `Seo`, JSON-LD (Organization/WebSite/Service/FAQ/Contact/
  Breadcrumb), sitemap.xml + robots.txt.
- **Integrations**: all behind env vars; WhatsApp/Razorpay/Challan run in clearly-marked demo/mock mode until
  real credentials are supplied. (MOCKED: challan data, WhatsApp Cloud API, Razorpay payments.)

## User personas
- Vehicle owner checking/resolving a challan.
- Business/fleet manager handling multiple vehicles.
- Internal staff (Super Admin / Admin / Support Agent / Legal Team) managing leads.

## Core requirements (static)
Private, non-government positioning; no guaranteed-outcome language; no fabricated statistics; navy #0B2D4A
primary with subtle saffron/green tricolor accents; premium, accessible, responsive; secrets via env only;
admin routes protected; documents never public.

## Implemented (with date)
- 2026-06: Full MVP — all 8 pages + legal pages, challan flow, leads/contact, payments (demo), WhatsApp deep
  links + webhook, admin dashboard, SEO, README. Tested E2E (backend 100%, frontend 100%, iteration_1).

## Backlog (prioritized)
- **P1**: Connect a real authorized challan API; activate live WhatsApp Cloud API; activate live Razorpay keys.
- **P1**: Staff management UI for super admin (create/assign roles) — backend endpoints exist.
- **P2**: CSV/PDF export of leads; email/WhatsApp notifications on new leads (Resend/WA template).
- **P2**: Google Analytics 4 / GTM event wiring (events already specified).
- **P2**: Location landing pages (only where genuine service exists).

## Next tasks
Await user review; wire real credentials (challan API, WhatsApp, Razorpay) when provided; add analytics.
