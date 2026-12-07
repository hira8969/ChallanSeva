import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import WhatsAppButton from "./WhatsAppButton";
import MobileBottomBar from "./MobileBottomBar";
import DisclaimerBar from "./DisclaimerBar";

export default function Layout({ children, whatsappMessage }) {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <DisclaimerBar />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <WhatsAppButton message={whatsappMessage} />
      <MobileBottomBar />
      <div className="h-16 md:hidden" aria-hidden="true" />
    </div>
  );
}
