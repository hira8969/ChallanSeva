import {
  SearchCheck, Gavel, ShieldAlert, Truck, FileCheck2,
  Landmark, BookOpen, Building2, Scale, CreditCard,
} from "lucide-react";

export const NAV_LINKS = [
  { label: "Home", to: "/" },
  { label: "Check Challan", to: "/check-challan" },
  { label: "Services", to: "/services" },
  { label: "About Us", to: "/about" },
  { label: "Legal Assistance", to: "/legal-assistance" },
  { label: "FAQ", to: "/faq" },
  { label: "Contact", to: "/contact" },
];

export const SERVICES = [
  {
    id: "challan-check",
    icon: SearchCheck,
    title: "Challan Check",
    short: "Look up traffic challan details linked to a vehicle, licence or challan number.",
    desc: "Check whether any traffic challans are associated with your vehicle. We help you fetch and understand challan information from authorized sources so you know exactly where you stand.",
  },
  {
    id: "challan-payment-assistance",
    icon: CreditCard,
    title: "Challan Payment Assistance",
    short: "Guidance on paying eligible challans through the correct official channels.",
    desc: "Understand the correct, lawful way to clear an eligible challan. We guide you through official payment routes and keep your government challan amount clearly separate from any professional service fee.",
  },
  {
    id: "legal-assistance",
    icon: Scale,
    title: "Legal Assistance",
    short: "Professional guidance for understanding and responding to challan matters.",
    desc: "Connect with legal professionals for guidance on eligible traffic challan matters. Availability of representation depends on the nature of the matter, jurisdiction and applicable law.",
  },
  {
    id: "challan-contestation",
    icon: ShieldAlert,
    title: "Challan Contestation",
    short: "Help preparing and submitting appeals for challans you believe are incorrect.",
    desc: "If you believe a challan was issued in error — wrong vehicle, faulty capture or incorrect offence — we help you understand and prepare the contestation process. Assistance subject to eligibility and applicable law.",
  },
  {
    id: "traffic-law-guidance",
    icon: BookOpen,
    title: "Traffic Law Guidance",
    short: "Clear explanations of traffic rules, offences and your rights.",
    desc: "Understand the Motor Vehicles Act provisions relevant to your situation, your rights, and your responsibilities — explained in plain language.",
  },
  {
    id: "virtual-court-assistance",
    icon: Gavel,
    title: "Virtual Court Assistance",
    short: "Guidance on the Virtual Court process for eligible traffic matters.",
    desc: "Understand how Virtual Court works for compoundable traffic offences and what the process involves. Outcomes remain with the official authority. Assistance subject to eligibility.",
  },
  {
    id: "lok-adalat-assistance",
    icon: Landmark,
    title: "Lok Adalat Process Assistance",
    short: "Support in understanding the Lok Adalat process for eligible matters.",
    desc: "Learn how National Lok Adalat proceedings work for eligible traffic matters and how to prepare. We never guarantee any settlement — any concession is decided by the bench as per applicable law.",
  },
  {
    id: "corporate-fleet",
    icon: Building2,
    title: "Corporate & Fleet Challan Management",
    short: "Organized challan support for businesses and vehicle fleets.",
    desc: "A dedicated desk for companies managing multiple vehicles — periodic challan screening, organized records and coordinated legal support across locations.",
  },
];

export const WHY_US = [
  { title: "Simple Process", desc: "A clear, guided flow from checking to resolution — no jargon, no confusion." },
  { title: "Professional Support", desc: "Guidance from experienced professionals when your matter needs it." },
  { title: "Transparent Information", desc: "Honest options with no false promises of guaranteed outcomes." },
  { title: "Secure Communication", desc: "Your information is handled carefully and shared only where needed." },
  { title: "Pan-India Assistance", desc: "Support for traffic challan matters across Indian states and UTs." },
];

export const HOW_IT_WORKS = [
  { num: "01", title: "Enter Details", desc: "Provide your vehicle number, driving licence or challan number to begin." },
  { num: "02", title: "View Challan", desc: "Review the challan information fetched from authorized sources." },
  { num: "03", title: "Understand Options", desc: "See your lawful options — payment, contestation or legal assistance." },
  { num: "04", title: "Take Action", desc: "Proceed with the right next step, with professional support if needed." },
];

export const FAQ_CATEGORIES = [
  {
    category: "General",
    items: [
      { q: "What is ChallanSEVA.org?", a: "ChallanSEVA.org is an independent, private legal-tech platform that helps vehicle owners check traffic challan information, understand their options, and obtain professional legal assistance for eligible matters. We are not a government website and are not affiliated with any government department, police, transport authority or court." },
      { q: "Is ChallanSEVA.org a government website?", a: "No. ChallanSEVA.org is a private legal-assistance platform. We are not affiliated with any government department, police department, transport department, Virtual Court or Lok Adalat. Official authorities remain responsible for the final status of any challan." },
      { q: "How can I contact support?", a: "You can reach us via the Contact page, email, phone or WhatsApp. The floating WhatsApp button is available on every page for quick assistance." },
    ],
  },
  {
    category: "Check Challan",
    items: [
      { q: "How can I check my challan?", a: "Go to the Check Challan page and enter your vehicle registration number, driving licence number or challan number. We fetch available challan information from authorized sources." },
      { q: "What information is required?", a: "Typically your vehicle registration number (or DL/challan number) and a mobile number so our team can assist you if needed. An email is optional." },
      { q: "Why does it say the service is being connected?", a: "Live challan lookup is connected to an authorized data source. When that connection is unavailable for your query, we route you to our support team who will assist you manually." },
    ],
  },
  {
    category: "Payment",
    items: [
      { q: "Can I pay my challan online?", a: "We guide you through lawful, official payment routes for eligible challans. Any government challan amount is always kept separate from ChallanSEVA.org's professional service fee." },
      { q: "What is the difference between the challan amount and your fee?", a: "The challan amount is the government penalty payable to the authority. ChallanSEVA.org's professional/service fee is a separate charge for legal assistance or documentation services, shown clearly before you pay." },
    ],
  },
  {
    category: "Legal Assistance",
    items: [
      { q: "How can I get legal assistance?", a: "Use the Legal Assistance page or contact us to request a consultation. We connect you with legal professionals for eligible traffic challan matters." },
      { q: "Can ChallanSEVA.org guarantee settlement?", a: "No. We never guarantee cancellation, reduction or settlement of any challan. The availability of representation, contestation or settlement depends on the nature of the matter, jurisdiction, eligibility and applicable law." },
      { q: "What is challan contestation?", a: "Contestation is the formal process of challenging a challan you believe was issued incorrectly. We help you understand and prepare for it, subject to eligibility and applicable law." },
    ],
  },
  {
    category: "Challan Contestation",
    items: [
      { q: "Can every challan be cancelled?", a: "No. Not every challan can be cancelled, waived or reduced. Each matter is assessed individually and outcomes are decided by the relevant authority or court as per law." },
      { q: "What is Virtual Court?", a: "Virtual Court is an online court mechanism used by authorities for certain compoundable traffic offences. We can help you understand the process; the outcome rests with the official court." },
      { q: "What is Lok Adalat?", a: "Lok Adalat is a forum for amicable settlement of eligible matters. Any concession is decided by the Lok Adalat bench as per applicable law — it is never guaranteed." },
    ],
  },
  {
    category: "Privacy",
    items: [
      { q: "Is my information secure?", a: "We handle your information carefully, collect only what is needed, and share it strictly for providing the requested assistance. Please see our Privacy Policy for full details." },
      { q: "Do you store my documents publicly?", a: "No. Uploaded documents are stored securely and are never exposed through public URLs." },
    ],
  },
  {
    category: "Refunds",
    items: [
      { q: "How do refunds work?", a: "Refunds apply only to ChallanSEVA.org professional/service fees as described in our Refund & Cancellation Policy. Government challan amounts paid to authorities are not refundable by us." },
    ],
  },
];

export const WHATSAPP_MESSAGES = {
  default: "Hello ChallanSEVA.org, I need assistance with a traffic challan.",
  check: "Hello ChallanSEVA.org, I want help checking my challan.",
  legal: "Hello ChallanSEVA.org, I need legal assistance regarding a traffic challan.",
  payment: "Hello ChallanSEVA.org, I need help with challan payment.",
  contact: "Hello ChallanSEVA.org, I would like to get in touch with your support team.",
};

export const LEGAL_LINKS = [
  { label: "Privacy Policy", to: "/privacy-policy" },
  { label: "Terms & Conditions", to: "/terms" },
  { label: "Refund Policy", to: "/refund-policy" },
  { label: "Disclaimer", to: "/disclaimer" },
  { label: "Cookie Policy", to: "/cookie-policy" },
  { label: "Service Delivery Policy", to: "/service-delivery-policy" },
];

export const STATUS_META = {
  pending: { label: "Pending", cls: "bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]" },
  paid: { label: "Paid / Closed", cls: "bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]" },
  disposed: { label: "Disposed", cls: "bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]" },
  under_process: { label: "Under Process", cls: "bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]" },
};
