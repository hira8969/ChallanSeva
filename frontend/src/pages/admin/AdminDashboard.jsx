import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Users, UserPlus, MessageCircle, FileSearch, Scale, Clock, CheckCircle2,
  LogOut, Search, Filter, X, ExternalLink, StickyNote, Loader2,
} from "lucide-react";
import Seo from "../../components/Seo";
import Logo from "../../components/Logo";
import ProtectedRoute from "../../components/ProtectedRoute";
import { useAuth } from "../../context/AuthContext";
import api, { formatApiError } from "../../lib/api";
import { useConfig, buildWhatsAppLink } from "../../lib/config";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../../components/ui/select";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Label } from "../../components/ui/label";
import { STATUS_META } from "../../lib/site";

const STATUSES = ["new", "contacted", "documents_pending", "under_review", "payment_pending", "in_progress", "resolved", "closed"];
const STATUS_LABEL = (s) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const statusCls = (s) =>
  ({ new: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]", resolved: "bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]", closed: "bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]" }[s] ||
    "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]");

const STAT_CARDS = [
  { key: "total_leads", label: "Total Leads", icon: Users },
  { key: "new_leads", label: "New Leads", icon: UserPlus },
  { key: "whatsapp_leads", label: "WhatsApp Leads", icon: MessageCircle },
  { key: "challan_requests", label: "Challan Requests", icon: FileSearch },
  { key: "legal_assistance_requests", label: "Legal Requests", icon: Scale },
  { key: "pending_cases", label: "Pending Cases", icon: Clock },
  { key: "completed_cases", label: "Completed", icon: CheckCircle2 },
];

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const config = useConfig();
  const [stats, setStats] = useState({});
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [active, setActive] = useState(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== "all") params.status = statusFilter;
      if (search) params.search = search;
      const [s, l] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/leads", { params }),
      ]);
      setStats(s.data);
      setLeads(l.data);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => { load(); }, [load]);

  const updateLead = async (id, payload) => {
    setSaving(true);
    try {
      const { data } = await api.patch(`/admin/leads/${id}`, payload);
      setActive(data);
      setNote("");
      toast.success("Lead updated");
      load();
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setSaving(false);
    }
  };

  const doLogout = async () => { await logout(); navigate("/admin"); };

  return (
    <div className="min-h-screen bg-[#F4F7F9]">
      <Seo title="Admin Dashboard | ChallanSEVA.org" description="Lead management dashboard." noindex />
      <header className="bg-white border-b border-[#E2E8ED] sticky top-0 z-30">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Logo className="h-8 w-auto" />
            <span className="hidden sm:inline text-sm font-semibold text-[#0B2D4A] border-l border-[#E2E8ED] pl-4">Admin</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-[#0F172A]">{user?.name}</p>
              <p className="text-[11px] text-[#66727D]">{STATUS_LABEL(user?.role || "")}</p>
            </div>
            <button onClick={doLogout} className="btn-secondary !px-3 !py-2 text-sm" data-testid="admin-logout"><LogOut className="h-4 w-4" /> Logout</button>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl font-bold text-[#0B2D4A]">Dashboard</h1>
        <p className="text-sm text-[#66727D] mt-1">Overview of leads and cases.</p>

        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {STAT_CARDS.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.key} className="card-surface p-4" data-testid={`stat-${c.key}`}>
                <Icon className="h-5 w-5 text-[#0B2D4A]" />
                <p className="mt-2 text-2xl font-bold text-[#0F172A] font-display">{stats[c.key] ?? 0}</p>
                <p className="text-[11px] text-[#66727D] leading-tight">{c.label}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-8 card-surface overflow-hidden">
          <div className="p-4 border-b border-[#E2E8ED] flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <h2 className="font-semibold text-[#0F172A]">Leads</h2>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, mobile, vehicle…" className="pl-9 w-full sm:w-64" data-testid="lead-search" />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40" data-testid="lead-status-filter"><Filter className="h-4 w-4 mr-1" /><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  {STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABEL(s)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="py-16 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-[#0B2D4A]" /></div>
            ) : leads.length === 0 ? (
              <p className="py-16 text-center text-sm text-[#66727D]">No leads found.</p>
            ) : (
              <table className="w-full text-sm" data-testid="leads-table">
                <thead className="bg-[#F8FAFC] text-[#66727D] text-left">
                  <tr>
                    {["Customer", "Mobile", "Service", "Challan", "Status", "Source", "Created", "Actions"].map((h) => (
                      <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {leads.map((l) => (
                    <tr key={l.id} className="border-t border-[#E2E8ED] hover:bg-[#F8FAFC]" data-testid={`lead-row-${l.id}`}>
                      <td className="px-4 py-3 font-medium text-[#0F172A] whitespace-nowrap">{l.name}</td>
                      <td className="px-4 py-3 text-[#334155] whitespace-nowrap">{l.mobile || "—"}</td>
                      <td className="px-4 py-3 text-[#334155] whitespace-nowrap">{STATUS_LABEL(l.service || "general")}</td>
                      <td className="px-4 py-3 text-[#334155] whitespace-nowrap">{l.challan_number || l.vehicle_number || "—"}</td>
                      <td className="px-4 py-3"><span className={`text-[11px] font-semibold px-2 py-1 rounded-full border whitespace-nowrap ${statusCls(l.status)}`}>{STATUS_LABEL(l.status)}</span></td>
                      <td className="px-4 py-3 text-[#334155] whitespace-nowrap">{STATUS_LABEL(l.source || "")}</td>
                      <td className="px-4 py-3 text-[#66727D] whitespace-nowrap">{new Date(l.created_at).toLocaleDateString("en-IN")}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button onClick={() => { setActive(l); setNote(""); }} className="text-[#0B2D4A] font-medium hover:underline" data-testid={`lead-view-${l.id}`}>View</button>
                          {l.mobile && (
                            <a href={buildWhatsAppLink(config.whatsapp_number || l.mobile, `Hello ${l.name}, this is ChallanSEVA.org support.`)} target="_blank" rel="noopener noreferrer" className="text-[#25D366]" title="WhatsApp"><MessageCircle className="h-4 w-4" /></a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </main>

      <Dialog open={!!active} onOpenChange={(v) => !v && setActive(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto" data-testid="lead-detail-dialog">
          {active && (
            <>
              <DialogHeader><DialogTitle className="text-[#0B2D4A]">{active.name}</DialogTitle></DialogHeader>
              <div className="space-y-1 text-sm">
                {[["Mobile", active.mobile], ["Email", active.email], ["Vehicle", active.vehicle_number], ["Challan", active.challan_number], ["Service", STATUS_LABEL(active.service || "")], ["Source", STATUS_LABEL(active.source || "")], ["Subject", active.subject], ["Message", active.message]].filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} className="flex gap-3 py-1.5 border-b border-[#F1F5F9]"><span className="text-[#66727D] w-24 shrink-0">{k}</span><span className="text-[#0F172A]">{v}</span></div>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <Label>Status</Label>
                  <Select value={active.status} onValueChange={(v) => updateLead(active.id, { status: v })}>
                    <SelectTrigger className="mt-1" data-testid="lead-status-update"><SelectValue /></SelectTrigger>
                    <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABEL(s)}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="assign">Assigned Agent</Label>
                  <Input id="assign" defaultValue={active.assigned_agent || ""} onBlur={(e) => e.target.value !== (active.assigned_agent || "") && updateLead(active.id, { assigned_agent: e.target.value })} className="mt-1" placeholder="Agent name" data-testid="lead-assign-input" />
                </div>
              </div>

              <div>
                <Label htmlFor="note">Add Note</Label>
                <div className="flex gap-2 mt-1">
                  <Textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} className="min-h-[44px]" placeholder="Internal note…" data-testid="lead-note-input" />
                  <button onClick={() => note && updateLead(active.id, { note })} disabled={saving || !note} className="btn-primary !px-3 shrink-0" data-testid="lead-note-save"><StickyNote className="h-4 w-4" /></button>
                </div>
              </div>

              {active.notes?.length > 0 && (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold text-[#66727D]">Notes</p>
                  {active.notes.map((n, i) => (
                    <div key={i} className="text-xs bg-[#F8FAFC] rounded-[8px] p-2.5"><p className="text-[#0F172A]">{n.text}</p><p className="text-[#94A3B8] mt-0.5">{n.by} • {new Date(n.at).toLocaleString("en-IN")}</p></div>
                  ))}
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  );
}
