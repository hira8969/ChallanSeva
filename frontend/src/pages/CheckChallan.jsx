import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { Search, Loader2, Lock, Zap, ShieldCheck, BadgeCheck, Car, CreditCard, IdCard } from "lucide-react";
import Seo from "../components/Seo";
import Breadcrumbs from "../components/Breadcrumbs";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../components/ui/select";
import api, { formatApiError } from "../lib/api";

const STATES = ["Odisha", "Delhi", "Maharashtra", "Karnataka", "Tamil Nadu", "West Bengal", "Uttar Pradesh", "Gujarat", "Telangana", "Rajasthan", "Other"];
const TRUST = [
  { icon: Lock, label: "Secure" }, { icon: ShieldCheck, label: "Private" },
  { icon: Zap, label: "Fast" }, { icon: BadgeCheck, label: "Reliable" },
];

export default function CheckChallan() {
  const navigate = useNavigate();
  const location = useLocation();
  const [tab, setTab] = useState("vehicle");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ query: "", state: "", mobile: "", email: "" });

  useEffect(() => {
    if (location.state?.prefill) setForm((f) => ({ ...f, query: location.state.prefill }));
  }, [location.state]);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: typeof v === "string" ? v : v.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.query.trim()) return toast.error("Please enter the required number.");
    if (!form.mobile.trim()) return toast.error("Please enter your mobile number so we can assist you.");
    setLoading(true);
    try {
      const { data } = await api.post("/challan/check", {
        search_type: tab,
        query: form.query.trim(),
        state: form.state || null,
        mobile: form.mobile.trim(),
        email: form.email || null,
      });
      navigate("/challan-details", { state: { result: data, query: form.query.trim(), searchType: tab } });
    } catch (e2) {
      toast.error(formatApiError(e2.response?.data?.detail) || e2.message);
    } finally {
      setLoading(false);
    }
  };

  const queryLabel = tab === "vehicle" ? "Vehicle Registration Number" : tab === "licence" ? "Driving Licence Number" : "Challan Number";
  const placeholder = tab === "vehicle" ? "e.g. OD02AB1234" : tab === "licence" ? "e.g. OD0220180001234" : "e.g. OD024120001234";

  return (
    <>
      <Seo
        title="Check Traffic Challan Online | ChallanSEVA.org"
        description="Check your traffic challan details using your vehicle number, driving licence or challan number and get assistance with eligible challan-related services."
        canonical="https://challanseva.org/check-challan"
      />
      <section className="bg-[#F4F7F9] border-b border-[#E2E8ED]">
        <div className="container-page py-12 sm:py-16">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Check Challan" }]} />
          <div className="max-w-2xl mx-auto text-center mt-6">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#0B2D4A]">Check Your Challan</h1>
            <p className="mt-3 text-base sm:text-lg text-[#66727D]">Enter your vehicle or challan details to get started.</p>
          </div>

          <div className="max-w-2xl mx-auto mt-8">
            <div className="card-surface p-5 sm:p-7">
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList className="grid grid-cols-3 w-full bg-[#F4F7F9]">
                  <TabsTrigger value="vehicle" data-testid="tab-vehicle" className="data-[state=active]:bg-white data-[state=active]:text-[#0B2D4A] data-[state=active]:shadow-sm">
                    <Car className="h-4 w-4 mr-1.5 hidden sm:inline" /> Vehicle No.
                  </TabsTrigger>
                  <TabsTrigger value="licence" data-testid="tab-licence" className="data-[state=active]:bg-white data-[state=active]:text-[#0B2D4A] data-[state=active]:shadow-sm">
                    <IdCard className="h-4 w-4 mr-1.5 hidden sm:inline" /> Licence
                  </TabsTrigger>
                  <TabsTrigger value="challan" data-testid="tab-challan" className="data-[state=active]:bg-white data-[state=active]:text-[#0B2D4A] data-[state=active]:shadow-sm">
                    <CreditCard className="h-4 w-4 mr-1.5 hidden sm:inline" /> Challan No.
                  </TabsTrigger>
                </TabsList>

                {["vehicle", "licence", "challan"].map((t) => (
                  <TabsContent key={t} value={t} className="mt-5">
                    <form onSubmit={submit} className="space-y-4 text-left">
                      <div>
                        <Label htmlFor="query">{queryLabel}</Label>
                        <Input id="query" data-testid="challan-query-input" value={form.query}
                          onChange={(e) => set("query")(e.target.value.toUpperCase())}
                          placeholder={placeholder} className="mt-1 uppercase" />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <Label>State</Label>
                          <Select value={form.state} onValueChange={set("state")}>
                            <SelectTrigger className="mt-1" data-testid="challan-state-select"><SelectValue placeholder="Select state" /></SelectTrigger>
                            <SelectContent>
                              {STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="mobile">Mobile Number</Label>
                          <Input id="mobile" data-testid="challan-mobile-input" value={form.mobile} onChange={set("mobile")} placeholder="10-digit mobile" className="mt-1" />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="email">Email <span className="text-[#94A3B8]">(optional)</span></Label>
                        <Input id="email" data-testid="challan-email-input" type="email" value={form.email} onChange={set("email")} placeholder="you@example.com" className="mt-1" />
                      </div>
                      <button type="submit" disabled={loading} className="btn-primary w-full" data-testid="check-challan-submit">
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Check Challan
                      </button>
                    </form>
                  </TabsContent>
                ))}
              </Tabs>

              <div className="mt-5 grid grid-cols-4 gap-2">
                {TRUST.map(({ icon: Icon, label }) => (
                  <div key={label} className="flex flex-col items-center gap-1 bg-[#F4F7F9] rounded-[8px] py-2.5" data-testid={`trust-${label.toLowerCase()}`}>
                    <Icon className="h-4 w-4 text-[#0B2D4A]" />
                    <span className="text-[11px] font-medium text-[#66727D]">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 text-center">
              <p className="text-xs text-[#94A3B8]">Try the demo: enter <button className="font-semibold text-[#0B2D4A] underline" onClick={() => { setTab("vehicle"); setForm((f) => ({ ...f, query: "OD02AB1234", mobile: f.mobile || "9000000000" })); }} data-testid="demo-fill-btn">OD02AB1234</button> or MH02CD5678 (vehicle tab).</p>
            </div>

            <div className="mt-6 card-surface p-4 bg-[#0B2D4A]/[0.03] border-[#0B2D4A]/10">
              <p className="text-xs text-[#334155] leading-relaxed">
                <strong className="text-[#0B2D4A]">Note:</strong> ChallanSEVA.org is an independent private platform and is not a government
                website. Challan information is fetched from authorized sources. When a live data source is unavailable for your query,
                our support team will assist you directly.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
