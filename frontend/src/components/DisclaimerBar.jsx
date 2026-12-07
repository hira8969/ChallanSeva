import { ShieldCheck } from "lucide-react";

export default function DisclaimerBar() {
  return (
    <div className="bg-[#0B2D4A]/[0.05] border-b border-[#0B2D4A]/10 text-[#334155]" data-testid="gov-disclaimer-bar">
      <div className="container-page py-1.5 flex items-center justify-center gap-2 text-center">
        <ShieldCheck className="h-3.5 w-3.5 text-[#0B2D4A] shrink-0" aria-hidden="true" />
        <p className="text-[11px] sm:text-xs leading-snug">
          <span className="font-semibold text-[#0B2D4A]">Private platform:</span>{" "}
          ChallanSEVA.org is an independent legal-tech service and is{" "}
          <span className="font-semibold">not a government website</span> or affiliated with any
          police, transport department or court.
        </p>
      </div>
    </div>
  );
}
