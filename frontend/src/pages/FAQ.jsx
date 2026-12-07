import { useState } from "react";
import Seo from "../components/Seo";
import Breadcrumbs from "../components/Breadcrumbs";
import { PageHero } from "../components/Section";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "../components/ui/accordion";
import { FAQ_CATEGORIES } from "../lib/site";

export default function FAQ() {
  const [active, setActive] = useState(FAQ_CATEGORIES[0].category);
  const current = FAQ_CATEGORIES.find((c) => c.category === active);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_CATEGORIES.flatMap((c) =>
      c.items.map((it) => ({
        "@type": "Question", name: it.q,
        acceptedAnswer: { "@type": "Answer", text: it.a },
      }))
    ),
  };

  return (
    <>
      <Seo title="Traffic Challan FAQs | ChallanSEVA.org" description="Answers to common questions about checking challans, payments, legal assistance, contestation, privacy and refunds at ChallanSEVA.org." canonical="https://challanseva.org/faq" jsonLd={jsonLd} />
      <PageHero
        eyebrow="FAQ"
        title="Frequently Asked Questions"
        subtitle="Answers about checking challans, payments, legal assistance and more."
        breadcrumbs={<Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "FAQ" }]} />}
      />
      <section className="container-page py-16 sm:py-20 grid lg:grid-cols-4 gap-8">
        <aside className="lg:col-span-1">
          <div className="lg:sticky lg:top-24 flex lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0">
            {FAQ_CATEGORIES.map((c) => (
              <button
                key={c.category}
                onClick={() => setActive(c.category)}
                data-testid={`faq-cat-${c.category.toLowerCase().replace(/\s+/g, "-")}`}
                className={`text-left whitespace-nowrap px-4 py-2.5 rounded-[8px] text-sm font-medium transition-colors ${active === c.category ? "bg-[#0B2D4A] text-white" : "text-[#334155] hover:bg-[#F4F7F9]"}`}
              >
                {c.category}
              </button>
            ))}
          </div>
        </aside>
        <div className="lg:col-span-3">
          <Accordion type="single" collapsible className="space-y-3" data-testid="faq-accordion">
            {current.items.map((it, i) => (
              <AccordionItem key={i} value={`item-${i}`} className="card-surface px-5 border">
                <AccordionTrigger className="text-left text-[#0F172A] font-semibold hover:no-underline" data-testid={`faq-q-${i}`}>{it.q}</AccordionTrigger>
                <AccordionContent className="text-sm text-[#66727D] leading-relaxed">{it.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </>
  );
}
