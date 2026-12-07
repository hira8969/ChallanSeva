export function PageHero({ eyebrow, title, subtitle, children, breadcrumbs }) {
  return (
    <section className="bg-[#F4F7F9] border-b border-[#E2E8ED]">
      <div className="container-page py-12 sm:py-16">
        {breadcrumbs}
        {eyebrow && <span className="eyebrow mt-5 mb-4">{eyebrow}</span>}
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0B2D4A] leading-[1.14] mt-2">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-4 text-base sm:text-lg text-[#66727D] leading-relaxed max-w-2xl">{subtitle}</p>
        )}
        {children}
      </div>
    </section>
  );
}

export function SectionHeading({ eyebrow, title, subtitle, center = false }) {
  return (
    <div className={center ? "text-center max-w-2xl mx-auto" : "max-w-2xl"}>
      {eyebrow && <span className="eyebrow mb-4">{eyebrow}</span>}
      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B2D4A]">{title}</h2>
      {subtitle && <p className="mt-3 text-base text-[#66727D] leading-relaxed">{subtitle}</p>}
    </div>
  );
}
