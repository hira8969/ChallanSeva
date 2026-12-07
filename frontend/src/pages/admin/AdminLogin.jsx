import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Lock, Loader2, ShieldCheck, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import Seo from "../../components/Seo";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { useAuth } from "../../context/AuthContext";

export default function AdminLogin() {
  const { user, checked, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (checked && user) navigate("/admin/dashboard", { replace: true });
  }, [checked, user, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (res.ok) {
      toast.success("Welcome back!");
      navigate("/admin/dashboard", { replace: true });
    } else {
      toast.error(res.error);
    }
  };

  return (
    <>
      <Seo title="Admin Portal | ChallanSEVA.org" description="Secure admin portal." noindex />
      <div className="min-h-screen bg-[#0B2D4A] flex flex-col items-center justify-center px-4">
        <Link to="/" className="inline-flex items-center gap-1.5 text-white/70 hover:text-white text-sm mb-6"><ArrowLeft className="h-4 w-4" /> Back to website</Link>
        <div className="w-full max-w-md bg-white rounded-[12px] p-8 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-[10px] bg-[#0B2D4A] flex items-center justify-center text-white"><Lock className="h-5 w-5" /></div>
            <div>
              <h1 className="text-xl font-bold text-[#0B2D4A]">Admin Portal</h1>
              <p className="text-xs text-[#66727D]">ChallanSEVA.org lead management</p>
            </div>
          </div>
          <form onSubmit={submit} className="mt-6 space-y-4" data-testid="admin-login-form">
            <div><Label htmlFor="a-email">Email</Label><Input id="a-email" data-testid="admin-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1" placeholder="admin@challanseva.org" /></div>
            <div><Label htmlFor="a-pass">Password</Label><Input id="a-pass" data-testid="admin-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1" placeholder="••••••••" /></div>
            <button type="submit" disabled={loading} className="btn-primary w-full" data-testid="admin-login-submit">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} Sign In
            </button>
          </form>
          <p className="mt-4 text-[11px] text-[#94A3B8] text-center">Authorized personnel only. Access is logged.</p>
        </div>
      </div>
    </>
  );
}
