import { Target, Eye, ShieldCheck, Scale, Users, Handshake } from "lucide-react";
import Seo from "../components/Seo";
import Breadcrumbs from "../components/Breadcrumbs";
import { PageHero } from "../components/Section";

const VALUES = [
  { icon: ShieldCheck, title: "Transparency", desc: "Honest options and clear information — never false guarantees." },
  { icon: Scale, title: "Legal Responsibility", desc: "We operate within applicable law and respect official authority." },
  { icon: Users, title: "User-First", desc: "Simple guidance designed around the people we serve." },
  { icon: Handshake, title: "Reliability", desc: "Professional support you can count on, when you need it." },
];

export default function About() {
  return (
    <>
      <Seo title="About ChallanSEVA.org | Traffic Challan Legal Assistance" description="ChallanSEVA.org is an independent private legal-tech platform making traffic-challan information and legal assistance simpler, more accessible and easier to understand." canonical="https://challanseva.org/about" />
      <PageHero
        eyebrow="About Us"
        title="About ChallanSEVA.org"
        subtitle="An independent, private legal-tech platform focused on making traffic-challan assistance simpler and more accessible for everyone."
        breadcrumbs={<Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "About Us" }]} />}
      />

      <section className="container-page py-16 sm:py-20">
        <div className="grid lg:grid-cols-2 gap-10 items-start">
          <div>
            <p className="text-base text-[#334155] leading-relaxed">
              ChallanSEVA.org was built to remove the confusion around traffic challans. Checking a challan,
              understanding the applicable law, and knowing your lawful options shouldn’t require guesswork.
              We bring technology and professional legal guidance together so vehicle owners and businesses
              can act with clarity and confidence.
            </p>
            <p className="mt-4 text-base text-[#334155] leading-relaxed">
              We are a <strong>private platform</strong> — not a government authority, police department,
              transport department or court. We do not claim affiliation with any government body. Official
              authorities remain responsible for the final status of any challan.
            </p>
          </div>
          <div className="grid gap-5">
            <div className="card-surface p-6" data-testid="about-mission">
              <div className="h-10 w-10 rounded-[10px] bg-[#0B2D4A]/[0.06] flex items-center justify-center text-[#0B2D4A]"><Target className="h-5 w-5" /></div>
              <h2 className="mt-3 text-xl font-semibold text-[#0F172A]">Our Mission</h2>
              <p className="mt-2 text-sm text-[#66727D] leading-relaxed">To make traffic-challan information and legal assistance simpler, more accessible and easier to understand.</p>
            </div>
            <div className="card-surface p-6" data-testid="about-vision">
              <div className="h-10 w-10 rounded-[10px] bg-[#0B2D4A]/[0.06] flex items-center justify-center text-[#0B2D4A]"><Eye className="h-5 w-5" /></div>
              <h2 className="mt-3 text-xl font-semibold text-[#0F172A]">Our Vision</h2>
              <p className="mt-2 text-sm text-[#66727D] leading-relaxed">A more informed and responsible driving ecosystem supported by technology and professional guidance.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#F4F7F9] border-y border-[#E2E8ED]">
        <div className="container-page py-16">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2D4A] text-center">Our Values</h2>
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {VALUES.map((v) => {
              const Icon = v.icon;
              return (
                <div key={v.title} className="card-surface p-6 card-hover" data-testid={`value-${v.title.toLowerCase().replace(/\s+/g, "-")}`}>
                  <Icon className="h-5 w-5 text-[#0B2D4A]" />
                  <h3 className="mt-3 text-base font-semibold text-[#0F172A]">{v.title}</h3>
                  <p className="mt-1.5 text-sm text-[#66727D]">{v.desc}</p>
                </div>
              );
            })}
          </div>
          <p className="mt-10 text-center text-lg font-semibold text-[#0B2D4A] font-display">“Check. Understand. Resolve.”</p>
        </div>
      </section>
    </>
  );
}
