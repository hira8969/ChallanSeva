import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { ConfigProvider } from "@/lib/config";
import { AuthProvider } from "@/context/AuthContext";
import Layout from "@/components/Layout";

import Home from "@/pages/Home";
import CheckChallan from "@/pages/CheckChallan";
import ChallanDetails from "@/pages/ChallanDetails";
import Services from "@/pages/Services";
import About from "@/pages/About";
import LegalAssistance from "@/pages/LegalAssistance";
import FAQ from "@/pages/FAQ";
import Contact from "@/pages/Contact";
import LegalPage from "@/pages/LegalPage";
import AdminLogin from "@/pages/admin/AdminLogin";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import NotFound from "@/pages/NotFound";

const Site = ({ children, whatsappMessage }) => (
  <Layout whatsappMessage={whatsappMessage}>{children}</Layout>
);

function App() {
  return (
    <div className="App">
      <ConfigProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Site><Home /></Site>} />
              <Route path="/check-challan" element={<Site whatsappMessage="Hello ChallanSEVA.org, I want help checking my challan."><CheckChallan /></Site>} />
              <Route path="/challan-details" element={<Site><ChallanDetails /></Site>} />
              <Route path="/services" element={<Site><Services /></Site>} />
              <Route path="/about" element={<Site><About /></Site>} />
              <Route path="/legal-assistance" element={<Site whatsappMessage="Hello ChallanSEVA.org, I need legal assistance regarding a traffic challan."><LegalAssistance /></Site>} />
              <Route path="/faq" element={<Site><FAQ /></Site>} />
              <Route path="/contact" element={<Site whatsappMessage="Hello ChallanSEVA.org, I would like to get in touch with your support team."><Contact /></Site>} />

              <Route path="/privacy-policy" element={<Site><LegalPage slug="privacy-policy" /></Site>} />
              <Route path="/terms" element={<Site><LegalPage slug="terms" /></Site>} />
              <Route path="/disclaimer" element={<Site><LegalPage slug="disclaimer" /></Site>} />
              <Route path="/refund-policy" element={<Site><LegalPage slug="refund-policy" /></Site>} />
              <Route path="/cookie-policy" element={<Site><LegalPage slug="cookie-policy" /></Site>} />
              <Route path="/service-delivery-policy" element={<Site><LegalPage slug="service-delivery-policy" /></Site>} />

              <Route path="/admin" element={<AdminLogin />} />
              <Route path="/admin/dashboard" element={<AdminDashboard />} />

              <Route path="*" element={<Site><NotFound /></Site>} />
            </Routes>
          </BrowserRouter>
          <Toaster position="top-center" richColors closeButton />
        </AuthProvider>
      </ConfigProvider>
    </div>
  );
}

export default App;
