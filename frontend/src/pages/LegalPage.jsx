import Seo from "../components/Seo";
import Breadcrumbs from "../components/Breadcrumbs";
import { PageHero } from "../components/Section";
import { LEGAL_CONTENT } from "../lib/legalContent";

export default function LegalPage({ slug }) {
  const data = LEGAL_CONTENT[slug];
  if (!data) return null;
  return (
    <>
      <Seo title={`${data.title} | ChallanSEVA.org`} description={data.intro} canonical={`https://challanseva.org/${slug}`} />
      <PageHero
        eyebrow="Legal"
        title={data.title}
        subtitle={data.updated}
        breadcrumbs={<Breadcrumbs items={[{ label: "Home", to: "/" }, { label: data.title }]} />}
      />
      <section className="container-page py-14 max-w-3xl">
        <p className="text-base text-[#334155] leading-relaxed" data-testid="legal-intro">{data.intro}</p>
        <div className="mt-8 space-y-8">
          {data.sections.map((s, i) => (
            <div key={i} data-testid={`legal-section-${i}`}>
              <h2 className="text-xl font-semibold text-[#0B2D4A]">{s.h}</h2>
              <ul className="mt-3 space-y-2 list-disc pl-5">
                {s.items.map((it, j) => (
                  <li key={j} className="text-sm text-[#66727D] leading-relaxed">{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 card-surface p-5 bg-[#0B2D4A]/[0.03] border-[#0B2D4A]/10">
          <p className="text-xs text-[#334155] leading-relaxed">ChallanSEVA.org is an independent private legal-tech platform and is not a government authority. For questions about this document, please contact us via the Contact page.</p>
        </div>
      </section>
    </>
  );
}
