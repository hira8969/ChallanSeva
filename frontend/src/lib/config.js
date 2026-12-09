import { useEffect, useState, createContext, useContext } from "react";
import api from "./api";

const ConfigContext = createContext({ config: null });

const DEFAULTS = {
  whatsapp_number: "917377875557",
  support_email: "support@challanseva.org",
  support_phone: "+91 90000 00000",
  challan_api_configured: false,
  payment_configured: false,
  razorpay_key_id: "",
  whatsapp_api_configured: false,
};

export function ConfigProvider({ children }) {
  const [config, setConfig] = useState(DEFAULTS);
  useEffect(() => {
    api.get("/config").then((r) => setConfig({ ...DEFAULTS, ...r.data })).catch(() => {});
  }, []);
  return <ConfigContext.Provider value={{ config }}>{children}</ConfigContext.Provider>;
}

export function useConfig() {
  return useContext(ConfigContext).config;
}

export function buildWhatsAppLink(number, message) {
  const n = (number || "917377875557").replace(/[^0-9]/g, "");
  return `https://wa.me/${n}?text=${encodeURIComponent(message || "")}`;
}
