import { useState } from "react";
import { Link } from "react-router-dom";
import { ShieldAlert, FileText, BookOpen, Gavel, Landmark, Building2, ArrowRight, AlertTriangle, Scale } from "lucide-react";
import Seo from "../components/Seo";
import Breadcrumbs from "../components/Breadcrumbs";
import { PageHero } from "../components/Section";
import PaymentDialog from "../components/PaymentDialog";
import { WHATSAPP_MESSAGES } from "../lib/site";
import { useConfig, buildWhatsAppLink } from "../lib/config";
import { WhatsAppIcon } from "../components/WhatsAppButton";

const SECTIONS = [
  { icon: ShieldAlert, title: "Challan Contestation", desc: "Guidance on challenging challans you believe were issued incorrectly, and preparing the required documentation." },
  { icon: FileText, title: "Legal Notice Support", desc: "Assistance in understanding and responding to legal notices related to traffic violations." },
  { icon: BookOpen, title: "Traffic Law Consultation", desc: "Plain-language consultation on relevant Motor Vehicles Act provisions, rights and responsibilities." },
  { icon: Gavel, title: "Court / Virtual Court Guidance", desc: "Understand the Virtual Court process for eligible compoundable offences and how to prepare." },
  { icon: Landmark, title: "Lok Adalat Process Assistance", desc: "Support in understanding and preparing for National Lok Adalat proceedings for eligible matters." },
  { icon: Building2, title: "Corporate Traffic Compliance", desc: "Dedicated legal support for businesses and fleets managing traffic compliance across locations." },
];

export default function LegalAssistance() {
  const config = useConfig();
  const [payOpen, setPayOpen] = useState(false);
  return (
    <>
      <Seo title="Traffic Challan Legal Assistance | ChallanSEVA.org" description="Get professional guidance for understanding and responding to eligible traffic challan matters — contestation, legal notices, Virtual Court and Lok Adalat process assistance." canonical="https://challanseva.org/legal-assistance" />
      <PageHero
        eyebrow="Legal Assistance"
        title="Legal Assistance for Traffic Challans"
        subtitle="Get professional guidance for understanding and responding to eligible traffic challan matters."
        breadcrumbs={<Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Legal Assistance" }]} />}
      >
        <div className="mt-7 flex flex-col sm:flex-row gap-3">
          <button onClick={() => setPayOpen(true)} className="btn-primary" data-testid="consult-legal-btn"><Scale className="h-4 w-4" /> Consult a Legal Professional</button>
          <a href={buildWhatsAppLink(config.whatsapp_number, WHATSAPP_MESSAGES.legal)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp" data-testid="legal-whatsapp"><WhatsAppIcon className="h-4 w-4" /> Talk on WhatsApp</a>
        </div>
      </PageHero>

      <section className="container-page py-16 sm:py-20">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="card-surface card-hover p-6" data-testid={`legal-section-${s.title.toLowerCase().replace(/[^a-z]+/g, "-")}`}>
                <div className="h-11 w-11 rounded-[10px] bg-[#0B2D4A]/[0.06] flex items-center justify-center text-[#0B2D4A]"><Icon className="h-5 w-5" /></div>
                <h3 className="mt-4 text-lg font-semibold text-[#0F172A]">{s.title}</h3>
                <p className="mt-2 text-sm text-[#66727D] leading-relaxed">{s.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 card-surface p-6 border-[#FDE68A] bg-[#FFFBEB] flex items-start gap-3" data-testid="legal-disclaimer">
          <AlertTriangle className="h-5 w-5 text-[#B45309] mt-0.5 shrink-0" />
          <div>
            <h3 className="text-sm font-semibold text-[#B45309]">Important Disclaimer</h3>
            <p className="mt-1.5 text-sm text-[#92400E] leading-relaxed">
              Availability of legal representation, contestation or settlement depends on the nature of the matter,
              jurisdiction, eligibility and applicable law. We do <strong>not</strong> make claims such as “100% challan
              cancellation”, “guaranteed reduction” or “guaranteed settlement”, and we are not a government authority.
            </p>
          </div>
        </div>
      </section>

      <PaymentDialog open={payOpen} onOpenChange={setPayOpen} service="Legal Consultation" amount={999} />
    </>
  );
}
