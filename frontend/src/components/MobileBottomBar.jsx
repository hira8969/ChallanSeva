import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { useConfig, buildWhatsAppLink } from "../lib/config";
import { WhatsAppIcon } from "./WhatsAppButton";
import { WHATSAPP_MESSAGES } from "../lib/site";

export default function MobileBottomBar() {
  const config = useConfig();
  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E2E8ED] grid grid-cols-2 gap-2 p-2.5" data-testid="mobile-bottom-bar">
      <Link to="/check-challan" className="btn-primary !py-2.5 text-sm" data-testid="bottombar-check-challan">
        <Search className="h-4 w-4" /> Check Challan
      </Link>
      <a
        href={buildWhatsAppLink(config.whatsapp_number, WHATSAPP_MESSAGES.default)}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-whatsapp !py-2.5 text-sm"
        data-testid="bottombar-whatsapp"
      >
        <WhatsAppIcon className="h-4 w-4" /> WhatsApp
      </a>
    </div>
  );
}
