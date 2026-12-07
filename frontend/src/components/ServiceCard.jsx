import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function ServiceCard({ service, showContact = true }) {
  const Icon = service.icon;
  return (
    <div className="card-surface card-hover p-6 flex flex-col h-full" data-testid={`service-card-${service.id}`}>
      <div className="h-11 w-11 rounded-[10px] bg-[#0B2D4A]/[0.06] flex items-center justify-center text-[#0B2D4A]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-[#0F172A]">{service.title}</h3>
      <p className="mt-2 text-sm text-[#66727D] leading-relaxed flex-1">{service.short}</p>
      <div className="mt-4 flex items-center gap-4 pt-3 border-t border-[#E2E8ED]">
        <Link to="/services" className="text-sm font-medium text-[#0B2D4A] inline-flex items-center gap-1 hover:gap-1.5 transition-all">
          Learn More <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        {showContact && (
          <Link to="/contact" className="text-sm font-medium text-[#66727D] hover:text-[#0B2D4A]">Contact</Link>
        )}
      </div>
    </div>
  );
}
