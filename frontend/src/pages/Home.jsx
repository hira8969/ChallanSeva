import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import {
  ArrowRight, Search, ShieldCheck, Scale, MessageCircle,
  CheckCircle2, Lock, Zap, Headphones,
} from "lucide-react";
import Seo from "../components/Seo";
import ServiceCard from "../components/ServiceCard";
import { SectionHeading } from "../components/Section";
import { SERVICES, HOW_IT_WORKS, WHY_US, WHATSAPP_MESSAGES } from "../lib/site";
import { useConfig, buildWhatsAppLink } from "../lib/config";
import { WhatsAppIcon } from "../components/WhatsAppButton";

const TRUST = [
  { icon: Search, title: "Check Challan", desc: "Find your challan details quickly." },
  { icon: Lock, title: "Secure Process", desc: "Your information is handled securely." },
  { icon: Scale, title: "Legal Assistance", desc: "Get professional guidance when you need it." },
  { icon: Headphones, title: "Easy Support", desc: "Connect with our team through WhatsApp." },
];

export default function Home() {
  const navigate = useNavigate();
  const config = useConfig();
  const [quick, setQuick] = useState("");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ChallanSEVA.org",
    url: "https://challanseva.org",
    potentialAction: {
      "@type": "SearchAction",
      target: "https://challanseva.org/check-challan?q={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  };

  const startQuick = (e) => {
    e.preventDefault();
    navigate("/check-challan", { state: { prefill: quick } });
  };

  return (
    <>
      <Seo
        title="ChallanSEVA.org | Check & Resolve Traffic Challans with Legal Support"
        description="Check traffic challans, understand your options and get professional legal assistance through ChallanSEVA.org — an independent private legal-tech platform."
        canonical="https://challanseva.org/"
        jsonLd={jsonLd}
      />

      {/* HERO */}
      <section className="relative overflow-hidden bg-white">
        <div className="container-page py-14 sm:py-20 grid lg:grid-cols-2 gap-12 lg:gap-10 items-center">
          <div className="animate-fade-up">
            <span className="eyebrow">Independent Legal-Tech Advisory • India</span>
            <h1 className="mt-5 text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight text-[#0B2D4A] leading-[1.1]">
              Check &amp; Resolve Your Challan With Trusted{" "}
              <span className="text-saffron">Legal Support</span>.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#66727D] leading-relaxed max-w-xl">
              Check your challan details, understand your available options and get professional
              assistance for eligible traffic challan matters — simple, secure and professional.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <Link to="/check-challan" className="btn-primary" data-testid="hero-check-challan">
                <Search className="h-4 w-4" /> Check My Challan
              </Link>
              <Link to="/legal-assistance" className="btn-secondary" data-testid="hero-legal-assistance">
                <Scale className="h-4 w-4" /> Get Legal Assistance
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
              {["Secure & Private", "Pan-India Assistance", "Professional Guidance"].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5 text-sm text-[#334155]">
                  <CheckCircle2 className="h-4 w-4 text-brandgreen" /> {t}
                </span>
              ))}
            </div>
          </div>

          {/* Quick check card */}
          <div className="animate-fade-up" style={{ animationDelay: "120ms" }}>
            <div className="card-surface p-6 sm:p-7 relative">
              <div className="absolute -top-px left-6 right-6 tricolor-bar rounded-b" aria-hidden="true" />
              <div className="flex items-center gap-2 text-[#0B2D4A]">
                <ShieldCheck className="h-5 w-5" />
                <span className="text-sm font-semibold">Quick Challan Check</span>
              </div>
              <p className="mt-1.5 text-sm text-[#66727D]">Enter your vehicle number to get started.</p>
              <form onSubmit={startQuick} className="mt-4 space-y-3">
                <input
                  value={quick}
                  onChange={(e) => setQuick(e.target.value.toUpperCase())}
                  placeholder="e.g. OD02AB1234"
                  aria-label="Vehicle registration number"
                  data-testid="hero-quick-input"
                  className="w-full rounded-[8px] border border-[#E2E8ED] px-4 py-3 text-sm focus:border-[#0B2D4A] focus:ring-2 focus:ring-[#0B2D4A]/10 outline-none"
                />
                <button type="submit" className="btn-primary w-full" data-testid="hero-quick-submit">
                  <Search className="h-4 w-4" /> Check Challan
                </button>
              </form>
              <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                {["Secure", "Private", "Fast", "Reliable"].map((t) => (
                  <span key={t} className="text-[11px] font-medium text-[#66727D] bg-[#F4F7F9] rounded-[6px] py-1.5">{t}</span>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-[#94A3B8] leading-snug">
                Data is fetched from authorized sources. ChallanSEVA.org is a private platform, not a government authority.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST CARDS */}
      <section className="bg-[#F4F7F9] border-y border-[#E2E8ED]">
        <div className="container-page py-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {TRUST.map((t) => {
            const Icon = t.icon;
            return (
              <div key={t.title} className="card-surface p-5 card-hover" data-testid={`trust-card-${t.title.toLowerCase().replace(/\s+/g, "-")}`}>
                <div className="h-10 w-10 rounded-[10px] bg-[#0B2D4A]/[0.06] flex items-center justify-center text-[#0B2D4A]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3 text-base font-semibold text-[#0F172A]">{t.title}</h3>
                <p className="mt-1 text-sm text-[#66727D]">{t.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="container-page py-16 sm:py-20">
        <SectionHeading eyebrow="How It Works" title="Four simple steps to clarity" subtitle="From entering your details to taking the right action — we keep it transparent." />
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {HOW_IT_WORKS.map((s) => (
            <div key={s.num} className="relative card-surface p-6 card-hover" data-testid={`step-${s.num}`}>
              <span className="text-4xl font-bold font-display text-[#0B2D4A]/15">{s.num}</span>
              <h3 className="mt-2 text-lg font-semibold text-[#0F172A]">{s.title}</h3>
              <p className="mt-2 text-sm text-[#66727D] leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SERVICES PREVIEW */}
      <section className="bg-[#F4F7F9] border-y border-[#E2E8ED]">
        <div className="container-page py-16 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <SectionHeading eyebrow="Our Services" title="Assistance for every challan matter" subtitle="Professional help across checking, payment, contestation and legal guidance." />
            <Link to="/services" className="btn-secondary shrink-0" data-testid="home-view-all-services">
              View All Services <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {SERVICES.slice(0, 6).map((s) => (
              <ServiceCard key={s.id} service={s} showContact={false} />
            ))}
          </div>
          <p className="mt-6 text-xs text-[#66727D]">* Assistance subject to eligibility and applicable law. We never guarantee cancellation, reduction or settlement of any challan.</p>
        </div>
      </section>

      {/* WHY US */}
      <section className="container-page py-16 sm:py-20">
        <SectionHeading eyebrow="Why ChallanSEVA.org?" title="Trust built on transparency" center />
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {WHY_US.map((w) => (
            <div key={w.title} className="card-surface p-5 card-hover h-full" data-testid={`why-${w.title.toLowerCase().replace(/\s+/g, "-")}`}>
              <CheckCircle2 className="h-5 w-5 text-brandgreen" />
              <h3 className="mt-3 text-base font-semibold text-[#0F172A]">{w.title}</h3>
              <p className="mt-1.5 text-sm text-[#66727D] leading-relaxed">{w.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="bg-[#0B2D4A] text-white">
        <div className="container-page py-16 text-center">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold">Have a Challan Issue?</h2>
          <p className="mt-3 text-white/70 text-base sm:text-lg">Get the right assistance from professionals who put clarity first.</p>
          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/check-challan" className="inline-flex items-center justify-center gap-2 bg-white text-[#0B2D4A] font-medium px-6 py-3 rounded-[8px] hover:bg-white/90 transition-colors" data-testid="cta-check-challan">
              <Search className="h-4 w-4" /> Check Challan
            </Link>
            <a href={buildWhatsAppLink(config.whatsapp_number, WHATSAPP_MESSAGES.default)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp !px-6 !py-3" data-testid="cta-whatsapp">
              <WhatsAppIcon className="h-5 w-5" /> Talk on WhatsApp
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
