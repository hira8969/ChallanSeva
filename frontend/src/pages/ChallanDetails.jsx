import { useLocation, Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import {
  Car, Calendar, MapPin, AlertTriangle, FileText, IndianRupee,
  Info, Scale, CreditCard, Headphones, ArrowRight, Search, ShieldQuestion,
} from "lucide-react";
import Seo from "../components/Seo";
import Breadcrumbs from "../components/Breadcrumbs";
import PaymentDialog from "../components/PaymentDialog";
import { STATUS_META, WHATSAPP_MESSAGES } from "../lib/site";
import { useConfig, buildWhatsAppLink } from "../lib/config";
import { WhatsAppIcon } from "../components/WhatsAppButton";

function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.under_process;
  return <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${meta.cls}`} data-testid="challan-status-badge">{meta.label}</span>;
}

function Field({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-[#E2E8ED] last:border-0">
      <span className="flex items-center gap-2 text-sm text-[#66727D]"><Icon className="h-4 w-4" /> {label}</span>
      <span className="text-sm font-medium text-[#0F172A] text-right">{value}</span>
    </div>
  );
}

export default function ChallanDetails() {
  const location = useLocation();
  const navigate = useNavigate();
  const config = useConfig();
  const [payOpen, setPayOpen] = useState(false);
  const data = location.state?.result;
  const query = location.state?.query;

  if (!data) {
    return (
      <>
        <Seo title="Challan Details | ChallanSEVA.org" description="View your traffic challan details and available options." canonical="https://challanseva.org/challan-details" noindex />
        <div className="container-page py-24 text-center">
          <ShieldQuestion className="h-12 w-12 text-[#0B2D4A]/30 mx-auto" />
          <h1 className="mt-4 text-2xl font-bold text-[#0B2D4A]">No challan lookup yet</h1>
          <p className="mt-2 text-[#66727D]">Start by checking your challan details.</p>
          <Link to="/check-challan" className="btn-primary mt-6 inline-flex" data-testid="go-check-challan"><Search className="h-4 w-4" /> Check Challan</Link>
        </div>
      </>
    );
  }

  const records = data.records || [];
  const unavailable = data.mode === "unavailable" || records.length === 0;

  return (
    <>
      <Seo title="Challan Details | ChallanSEVA.org" description="View your traffic challan details, status and available lawful options." canonical="https://challanseva.org/challan-details" noindex />
      <section className="bg-[#F4F7F9] border-b border-[#E2E8ED]">
        <div className="container-page py-10">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Check Challan", to: "/check-challan" }, { label: "Challan Details" }]} />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-5">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-[10px] bg-white border border-[#E2E8ED] flex items-center justify-center text-[#0B2D4A]"><Car className="h-6 w-6" /></div>
              <div>
                <h1 className="text-2xl font-bold text-[#0B2D4A] tracking-tight">Challan Details</h1>
                <p className="text-sm text-[#66727D]">Lookup: <span className="font-medium text-[#0F172A]">{query}</span></p>
              </div>
            </div>
            {!unavailable && (
              <span className="text-sm text-[#0B2D4A] font-medium bg-white border border-[#E2E8ED] rounded-full px-3 py-1" data-testid="challan-count">{records.length} challan{records.length > 1 ? "s" : ""} found</span>
            )}
          </div>
        </div>
      </section>

      <div className="container-page py-10 grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {data.mode === "demo" && (
            <div className="rounded-[8px] bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] px-4 py-2.5 text-sm font-medium" data-testid="demo-banner">
              Demo / sample data — shown for illustration. No live challan API is connected yet.
            </div>
          )}

          {unavailable ? (
            <div className="card-surface p-8 text-center" data-testid="challan-unavailable">
              <Info className="h-10 w-10 text-[#0B2D4A]/40 mx-auto" />
              <h2 className="mt-4 text-xl font-semibold text-[#0F172A]">We couldn’t fetch this challan right now</h2>
              <p className="mt-2 text-sm text-[#66727D] max-w-md mx-auto leading-relaxed">{data.message}</p>
              <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
                <a href={buildWhatsAppLink(config.whatsapp_number, WHATSAPP_MESSAGES.check)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp" data-testid="unavailable-whatsapp"><WhatsAppIcon className="h-4 w-4" /> Chat with Support</a>
                <Link to="/contact" className="btn-secondary">Contact Us</Link>
              </div>
            </div>
          ) : (
            records.map((r) => (
              <div key={r.challan_number} className="card-surface p-6" data-testid="challan-record">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8ED]">
                  <div>
                    <p className="text-xs text-[#66727D]">Challan Number</p>
                    <p className="text-lg font-semibold text-[#0B2D4A]">{r.challan_number}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                <div className="mt-1">
                  <Field icon={Car} label="Vehicle Number" value={r.vehicle_number} />
                  <Field icon={Calendar} label="Date & Time" value={new Date(r.date_time).toLocaleString("en-IN")} />
                  <Field icon={MapPin} label="Location" value={r.location} />
                  <Field icon={AlertTriangle} label="Violation" value={r.violation} />
                  <Field icon={FileText} label="Applicable Section" value={r.section} />
                  <Field icon={IndianRupee} label="Challan Amount" value={`₹${r.amount}`} />
                </div>
                <div className="mt-5 flex flex-col sm:flex-row gap-3">
                  <button onClick={() => setPayOpen(true)} className="btn-primary flex-1" data-testid="pay-challan-btn"><CreditCard className="h-4 w-4" /> Pay Challan</button>
                  <Link to="/legal-assistance" className="btn-secondary flex-1" data-testid="get-legal-btn"><Scale className="h-4 w-4" /> Get Legal Assistance</Link>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-5">
          <div className="card-surface p-6">
            <h3 className="flex items-center gap-2 text-base font-semibold text-[#0B2D4A]"><Info className="h-4 w-4" /> Important Information</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[#66727D] leading-relaxed list-disc pl-4">
              <li>Challan information is fetched from authorized sources where a connection is available.</li>
              <li>Government challan amounts are paid to the official authority and are separate from ChallanSEVA.org service fees.</li>
              <li>Legal assistance, contestation and settlement are subject to eligibility and applicable law.</li>
              <li>The official authority remains responsible for the final status of any challan.</li>
              <li>Processing time and options may vary by state and jurisdiction.</li>
            </ul>
          </div>
          <div className="card-surface p-6 bg-[#0B2D4A] text-white">
            <h3 className="flex items-center gap-2 text-base font-semibold"><Headphones className="h-4 w-4" /> Need help with this challan?</h3>
            <p className="mt-2 text-sm text-white/70">Talk to our legal support team for guidance on your options.</p>
            <Link to="/legal-assistance" className="mt-4 inline-flex items-center justify-center gap-2 bg-white text-[#0B2D4A] font-medium px-4 py-2.5 rounded-[8px] w-full hover:bg-white/90" data-testid="talk-legal-support">Talk to Legal Support <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </aside>
      </div>

      <PaymentDialog open={payOpen} onOpenChange={setPayOpen} service="Challan Assistance Service Fee" amount={499} />
    </>
  );
}
