import { useState } from "react";
import { toast } from "sonner";
import { Loader2, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import api, { formatApiError } from "../lib/api";
import { useConfig } from "../lib/config";

function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function PaymentDialog({ open, onOpenChange, service, amount }) {
  const config = useConfig();
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    if (!name || !mobile) return toast.error("Please enter your name and mobile number.");
    setLoading(true);
    try {
      const { data: order } = await api.post("/payment/create-order", { service, amount, name, mobile });

      const finalize = async (payment_id, signature) => {
        const { data } = await api.post("/payment/verify", {
          order_id: order.order_id, payment_id, signature, service, amount,
        });
        toast.success("Payment successful! Our team will reach out shortly.");
        onOpenChange(false);
        return data;
      };

      if (config.payment_configured && order.key_id && order.key_id !== "demo") {
        const ok = await loadRazorpay();
        if (!ok) throw new Error("Could not load payment gateway.");
        const rzp = new window.Razorpay({
          key: order.key_id,
          amount: order.amount,
          currency: order.currency,
          name: "ChallanSEVA.org",
          description: service,
          order_id: order.order_id,
          prefill: { name, contact: mobile },
          theme: { color: "#0B2D4A" },
          handler: (resp) => finalize(resp.razorpay_payment_id, resp.razorpay_signature),
        });
        rzp.open();
      } else {
        // DEMO mode — no live keys configured
        await finalize(`pay_demo_${Date.now()}`, "demo_signature");
      }
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail) || e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="payment-dialog">
        <DialogHeader>
          <DialogTitle className="text-[#0B2D4A]">{service}</DialogTitle>
          <DialogDescription>
            Professional service fee: <strong className="text-[#0F172A]">₹{amount}</strong>.
            This is a ChallanSEVA.org service fee and is separate from any government challan amount.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 pt-2">
          <div>
            <Label htmlFor="pay-name">Full Name</Label>
            <Input id="pay-name" data-testid="payment-name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1" placeholder="Your name" />
          </div>
          <div>
            <Label htmlFor="pay-mobile">Mobile Number</Label>
            <Input id="pay-mobile" data-testid="payment-mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} className="mt-1" placeholder="10-digit mobile" />
          </div>
          {!config.payment_configured && (
            <p className="text-xs text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-[8px] px-3 py-2">
              Demo mode: payment gateway keys are not configured. This will simulate a successful payment.
            </p>
          )}
          <button onClick={handlePay} disabled={loading} className="btn-primary w-full" data-testid="payment-pay-button">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            Pay ₹{amount} Securely
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
