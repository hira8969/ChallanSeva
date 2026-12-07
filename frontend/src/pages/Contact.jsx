import { useState } from "react";
import { toast } from "sonner";
import { Phone, Mail, MapPin, Loader2, Send, Upload, MessageCircle } from "lucide-react";
import Seo from "../components/Seo";
import Breadcrumbs from "../components/Breadcrumbs";
import { PageHero } from "../components/Section";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../components/ui/select";
import api, { formatApiError } from "../lib/api";
import { useConfig, buildWhatsAppLink } from "../lib/config";
import { WhatsAppIcon } from "../components/WhatsAppButton";
import { WHATSAPP_MESSAGES } from "../lib/site";

const SUBJECTS = ["Challan Check", "Payment Help", "Legal Assistance", "Challan Contestation", "Corporate / Fleet", "Other"];

export default function Contact() {
  const config = useConfig();
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState(null);
  const [f, setF] = useState({ name: "", mobile: "", email: "", subject: "", vehicle_number: "", challan_number: "", message: "" });
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: typeof v === "string" ? v : v.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!f.name || !f.mobile || !f.message) return toast.error("Please fill name, mobile and message.");
    setLoading(true);
    try {
      const { data: lead } = await api.post("/contact", {
        name: f.name, mobile: f.mobile, email: f.email || null,
        vehicle_number: f.vehicle_number || null, challan_number: f.challan_number || null,
        subject: f.subject || "General", service: f.subject || "general",
        source: "contact_form", message: f.message,
      });
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("lead_id", lead.id);
        await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      }
      toast.success("Enquiry submitted! Our team will get back to you shortly.");
      setF({ name: "", mobile: "", email: "", subject: "", vehicle_number: "", challan_number: "", message: "" });
      setFile(null);
    } catch (e2) {
      toast.error(formatApiError(e2.response?.data?.detail) || e2.message);
    } finally {
      setLoading(false);
    }
  };

  const jsonLd = { "@context": "https://schema.org", "@type": "ContactPage", name: "Contact ChallanSEVA.org" };

  return (
    <>
      <Seo title="Contact ChallanSEVA.org | Challan Assistance" description="Get in touch with ChallanSEVA.org for traffic challan checking, payment help, legal assistance and support. Call, email or chat on WhatsApp." canonical="https://challanseva.org/contact" jsonLd={jsonLd} />
      <PageHero
        eyebrow="Contact"
        title="Get in Touch"
        subtitle="Have a question or need support? We’re here to help."
        breadcrumbs={<Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Contact" }]} />}
      />

      <section className="container-page py-16 sm:py-20 grid lg:grid-cols-5 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {[
            { icon: Phone, title: "Phone", value: config.support_phone, href: `tel:${config.support_phone}` },
            { icon: Mail, title: "Email", value: config.support_email, href: `mailto:${config.support_email}` },
            { icon: MapPin, title: "Office / Location", value: "India — Pan-India assistance", href: null },
          ].map((c) => {
            const Icon = c.icon;
            const inner = (
              <>
                <div className="h-10 w-10 rounded-[10px] bg-[#0B2D4A]/[0.06] flex items-center justify-center text-[#0B2D4A] shrink-0"><Icon className="h-5 w-5" /></div>
                <div><p className="text-sm font-semibold text-[#0F172A]">{c.title}</p><p className="text-sm text-[#66727D] break-all">{c.value}</p></div>
              </>
            );
            return c.href ? (
              <a key={c.title} href={c.href} className="card-surface card-hover p-5 flex items-center gap-4" data-testid={`contact-${c.title.toLowerCase().split(" ")[0]}`}>{inner}</a>
            ) : (
              <div key={c.title} className="card-surface p-5 flex items-center gap-4">{inner}</div>
            );
          })}
          <div className="card-surface p-6 bg-[#0B2D4A] text-white">
            <h3 className="flex items-center gap-2 text-base font-semibold"><MessageCircle className="h-4 w-4" /> Need Immediate Assistance?</h3>
            <p className="mt-2 text-sm text-white/70">Talk to our support team on WhatsApp for a quick response.</p>
            <a href={buildWhatsAppLink(config.whatsapp_number, WHATSAPP_MESSAGES.contact)} target="_blank" rel="noopener noreferrer" className="btn-whatsapp w-full mt-4" data-testid="contact-whatsapp-cta"><WhatsAppIcon className="h-4 w-4" /> Chat on WhatsApp</a>
          </div>
        </div>

        <div className="lg:col-span-3">
          <form onSubmit={submit} className="card-surface p-6 sm:p-8 space-y-4" data-testid="contact-form">
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label htmlFor="c-name">Name</Label><Input id="c-name" data-testid="contact-name" value={f.name} onChange={set("name")} className="mt-1" placeholder="Full name" /></div>
              <div><Label htmlFor="c-mobile">Mobile Number</Label><Input id="c-mobile" data-testid="contact-mobile" value={f.mobile} onChange={set("mobile")} className="mt-1" placeholder="10-digit mobile" /></div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label htmlFor="c-email">Email</Label><Input id="c-email" data-testid="contact-email" type="email" value={f.email} onChange={set("email")} className="mt-1" placeholder="you@example.com" /></div>
              <div>
                <Label>Subject</Label>
                <Select value={f.subject} onValueChange={set("subject")}>
                  <SelectTrigger className="mt-1" data-testid="contact-subject"><SelectValue placeholder="Select subject" /></SelectTrigger>
                  <SelectContent>{SUBJECTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><Label htmlFor="c-vehicle">Vehicle Number <span className="text-[#94A3B8]">(optional)</span></Label><Input id="c-vehicle" data-testid="contact-vehicle" value={f.vehicle_number} onChange={(e) => set("vehicle_number")(e.target.value.toUpperCase())} className="mt-1 uppercase" placeholder="e.g. OD02AB1234" /></div>
              <div><Label htmlFor="c-challan">Challan Number <span className="text-[#94A3B8]">(optional)</span></Label><Input id="c-challan" data-testid="contact-challan" value={f.challan_number} onChange={set("challan_number")} className="mt-1" placeholder="Challan No." /></div>
            </div>
            <div><Label htmlFor="c-message">Message</Label><Textarea id="c-message" data-testid="contact-message" value={f.message} onChange={set("message")} className="mt-1 min-h-[120px]" placeholder="How can we help?" /></div>
            <div>
              <Label>Upload Document <span className="text-[#94A3B8]">(optional)</span></Label>
              <label className="mt-1 flex items-center gap-3 border border-dashed border-[#CBD5E1] rounded-[8px] px-4 py-3 cursor-pointer hover:bg-[#F4F7F9] transition-colors" data-testid="contact-upload-label">
                <Upload className="h-4 w-4 text-[#0B2D4A]" />
                <span className="text-sm text-[#66727D]">{file ? file.name : "PDF, JPG or PNG — max 10MB"}</span>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" data-testid="contact-file-input" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </label>
              <p className="mt-1.5 text-[11px] text-[#94A3B8]">Your documents are stored securely and never exposed through public links.</p>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full" data-testid="contact-submit">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Submit Enquiry
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
