import { useState, useEffect } from "react";
import { Link, useLocation, NavLink } from "react-router-dom";
import { Menu, X, Search, Lock, ArrowRight } from "lucide-react";
import Logo from "./Logo";
import { NAV_LINKS } from "../lib/site";

export default function Header() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E8ED]" data-testid="site-header">
      <div className="container-page">
        <div className="flex items-center justify-between h-16">
          <Logo className="h-8 sm:h-9 w-auto" />

          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary">
            {NAV_LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === "/"}
                data-testid={`nav-${l.label.toLowerCase().replace(/\s+/g, "-")}`}
                className={({ isActive }) =>
                  `px-3 py-2 text-sm font-medium rounded-[8px] transition-colors ${
                    isActive ? "text-[#0B2D4A] bg-[#0B2D4A]/[0.06]" : "text-[#334155] hover:text-[#0B2D4A] hover:bg-[#F4F7F9]"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/admin" className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium text-[#66727D] hover:text-[#0B2D4A] px-2 py-1 rounded-[8px] transition-colors" data-testid="admin-portal-link">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Admin
            </Link>
            <Link to="/check-challan" className="btn-primary !px-4 !py-2 text-sm" data-testid="header-check-challan-cta">
              <Search className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Check Challan</span>
              <span className="sm:hidden">Check</span>
            </Link>
            <button
              className="lg:hidden p-2 text-[#0B2D4A] rounded-[8px] hover:bg-[#F4F7F9]"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              data-testid="mobile-menu-toggle"
            >
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-[#E2E8ED] bg-white animate-fade-up" data-testid="mobile-menu">
          <nav className="container-page py-3 flex flex-col" aria-label="Mobile">
            {NAV_LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === "/"}
                data-testid={`mobile-nav-${l.label.toLowerCase().replace(/\s+/g, "-")}`}
                className={({ isActive }) =>
                  `px-3 py-3 text-sm font-medium rounded-[8px] ${
                    isActive ? "text-[#0B2D4A] bg-[#0B2D4A]/[0.06]" : "text-[#334155]"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
            <Link to="/admin" className="px-3 py-3 text-sm font-medium text-[#66727D] inline-flex items-center gap-2">
              <Lock className="h-4 w-4" /> Admin Portal
            </Link>
            <Link to="/check-challan" className="btn-primary mt-2" data-testid="mobile-check-challan-cta">
              Check Challan <ArrowRight className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      )}
      <div className="tricolor-bar" aria-hidden="true" />
    </header>
  );
}
