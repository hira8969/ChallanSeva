import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import Seo from "../components/Seo";
import Breadcrumbs from "../components/Breadcrumbs";
import { PageHero } from "../components/Section";
import { SERVICES } from "../lib/site";

export default function Services() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: SERVICES.map((s, i) => ({
      "@type": "ListItem", position: i + 1,
      item: { "@type": "Service", name: s.title, description: s.short, provider: { "@type": "Organization", name: "ChallanSEVA.org" } },
    })),
  };
  return (
    <>
      <Seo title="Traffic Challan Services & Legal Assistance | ChallanSEVA.org" description="Explore ChallanSEVA.org services: challan check, payment assistance, legal assistance, contestation, traffic law guidance, Virtual Court and Lok Adalat process assistance, and corporate fleet support." canonical="https://challanseva.org/services" jsonLd={jsonLd} />
      <PageHero
        eyebrow="Our Services"
        title="Our Services"
        subtitle="Complete, professional support for traffic challans and related legal processes — for individuals and businesses across India."
        breadcrumbs={<Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Services" }]} />}
      />
      <section className="container-page py-16 sm:py-20">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SERVICES.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.id} id={s.id} className="card-surface card-hover p-6 flex flex-col scroll-mt-24" data-testid={`service-full-${s.id}`}>
                <div className="h-11 w-11 rounded-[10px] bg-[#0B2D4A]/[0.06] flex items-center justify-center text-[#0B2D4A]"><Icon className="h-5 w-5" /></div>
                <h3 className="mt-4 text-lg font-semibold text-[#0F172A]">{s.title}</h3>
                <p className="mt-2 text-sm text-[#66727D] leading-relaxed flex-1">{s.desc}</p>
                <div className="mt-4 pt-3 border-t border-[#E2E8ED] flex items-center gap-4">
                  <Link to="/contact" className="text-sm font-medium text-[#0B2D4A] inline-flex items-center gap-1 hover:gap-1.5 transition-all">Contact <ArrowRight className="h-3.5 w-3.5" /></Link>
                  <Link to="/legal-assistance" className="text-sm font-medium text-[#66727D] hover:text-[#0B2D4A]">Learn More</Link>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-8 card-surface p-5 bg-[#0B2D4A]/[0.03] border-[#0B2D4A]/10 flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-brandgreen mt-0.5 shrink-0" />
          <p className="text-sm text-[#334155] leading-relaxed">
            <strong>Important:</strong> We never promise that every challan can be cancelled, waived, reduced or settled.
            All assistance is <strong>subject to eligibility and applicable law</strong>. Outcomes of Virtual Court and
            Lok Adalat proceedings are decided solely by the relevant authority.
          </p>
        </div>
      </section>
    </>
  );
}
