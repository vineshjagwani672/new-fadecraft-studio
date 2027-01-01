import { todayISO, validBookingDate } from "@/lib/bookingDate.mjs";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SERVICES, SERVICE_FEE_PKR, TAX_RATE, getServiceById } from "@/data/services";
import { PACKAGE_PRESETS } from "@/data/package-presets";
import {
  bookingSlotKey,
  generateTimeSlots,
  INITIAL_MOCK_BOOKED_KEYS,
} from "@/lib/booking-utils";
import {
  buildWhatsAppBookingUrl,
  formatKarachiBookingMessage,
  notifyOwnerViaBackend,
  type WhatsAppBookingPayload,
} from "@/lib/whatsapp";
import { apiUrl } from "@/lib/api";

const PAYMENT_METHODS = [
  {
    id: "easypaisa",
    label: "EasyPaisa",
    number: "0315-3516936",
    title: "Vinesh Kumar",
    style: "border-green-500/30 bg-green-500/10",
    badge: "bg-green-500/20 text-green-300 border-green-500/30",
    active: "border-green-500/60 bg-green-500/15",
  },
  {
    id: "jazzcash",
    label: "JazzCash",
    number: "0315-3516936",
    title: "Vinesh Kumar",
    style: "border-red-500/30 bg-red-500/10",
    badge: "bg-red-500/20 text-red-300 border-red-500/30",
    active: "border-red-500/60 bg-red-500/15",
  },
  {
    id: "bank",
    label: "Allied Bank",
    number: "07210010109926090012",
    title: "Vinesh Kumar",
    style: "border-blue-500/30 bg-blue-500/10",
    badge: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    active: "border-blue-500/60 bg-blue-500/15",
  },
] as const;

type PaymentId = (typeof PAYMENT_METHODS)[number]["id"];



function BookingContent() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [cart, setCart]     = useState<Record<string, number>>({});
  const [date, setDate]     = useState(todayISO());
  const [time, setTime]     = useState<string | null>(null);
  const [name, setName]     = useState("");
  const [phone, setPhone]   = useState("");
  const [notes, setNotes]   = useState("");
  const [bookedKeys, setBookedKeys] = useState(() => new Set(INITIAL_MOCK_BOOKED_KEYS));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting]   = useState(false);
  const [success, setSuccess]         = useState<WhatsAppBookingPayload | null>(null);

  // Payment state
  const [paymentMethod,    setPaymentMethod]    = useState<PaymentId | null>(null);
  const [txnId,            setTxnId]            = useState("");
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);

  const selectedPayment = PAYMENT_METHODS.find((p) => p.id === paymentMethod);

  const whatsappConfigured =
    (import.meta.env.VITE_WHATSAPP_NUMBER ?? "").replace(/\D/g, "").length >= 10;

  useEffect(() => {
    const service = searchParams.get("service");
    const pkg     = searchParams.get("package");
    if (!service && !pkg) return;

    const validService = Boolean(service && getServiceById(service));
    const validPkg     = Boolean(pkg && PACKAGE_PRESETS[pkg]);

    if (!validService && !validPkg) { setSearchParams({}, { replace: true }); return; }

    let toastMsg = "";
    setCart((prev) => {
      const next = { ...prev };
      if (validService && service) {
        next[service] = (next[service] || 0) + 1;
        toastMsg = `${getServiceById(service)!.name} added to cart.`;
      }
      if (validPkg && pkg) {
        for (const id of PACKAGE_PRESETS[pkg].serviceIds) {
          if (!getServiceById(id)) continue;
          next[id] = (next[id] || 0) + 1;
        }
        toastMsg = `${PACKAGE_PRESETS[pkg].label} preset loaded.`;
      }
      return next;
    });

    if (toastMsg) toast.success(toastMsg);
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  const slots = useMemo(() => generateTimeSlots(), []);

  const subtotal = useMemo(() =>
    Object.entries(cart).reduce((sum, [id, qty]) => {
      const s = getServiceById(id);
      return s ? sum + s.price * qty : sum;
    }, 0),
  [cart]);

  const tax        = subtotal > 0 ? Math.round(subtotal * TAX_RATE) : 0;
  const serviceFee = subtotal > 0 ? SERVICE_FEE_PKR : 0;
  const grandTotal = subtotal + tax + serviceFee;
  const cartLines  = Object.entries(cart).filter(([, q]) => q > 0);

  function setQty(id: string, qty: number) {
    setCart((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });
  }

  function addOne(id: string) {
    setCart((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    toast.message(`${getServiceById(id)?.name} added.`);
  }

  function removeLine(id: string) { setQty(id, 0); toast("Removed from cart."); }

  function slotState(t: string) {
    return bookedKeys.has(bookingSlotKey(date, t)) ? "booked" as const : "open" as const;
  }

  function handleConfirmBooking() {
    if (!validBookingDate(date)) {
      setConfirmOpen(false);
      toast.error("Choose today or a future date.");
      return;
    }
    if (!time || cartLines.length === 0) { toast.error("Select services and a time slot first."); return; }
    if (!name.trim() || !phone.trim())  { toast.error("Name and phone are required."); return; }
    const key = bookingSlotKey(date, time);
    if (bookedKeys.has(key)) { toast.error("That slot was just taken — pick another."); return; }

    const linesSnapshot = cartLines.map(([id, qty]) => {
      const s = getServiceById(id)!;
      return { name: s.name, qty, lineTotal: s.price * qty };
    });

    setSubmitting(true);
    setTimeout(async () => {
      const ref = `FC-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      const payload: WhatsAppBookingPayload = {
        ref, date, time: time!, name: name.trim(),
        phone: phone.trim(), notes: notes.trim(),
        lines: linesSnapshot, grandTotal,
      };

      const notify = await notifyOwnerViaBackend(payload);

      if (!notify.ok) {
        setSubmitting(false);
        setConfirmOpen(false);
        toast.error("Booking could not be confirmed. Please try again.");
        return;
      }
      setBookedKeys((prev) => { const n = new Set(prev); n.add(key); return n; });
      setSuccess(payload);
      setCart({}); setTime(null); setNotes(""); setName(""); setPhone("");
      setConfirmOpen(false); setSubmitting(false);
      setPaymentMethod(null); setTxnId(""); setPaymentConfirmed(false);

      toast.success("Booking request submitted.");
    }, 450);
  }

  // ── Payment confirm handler ──────────────────────────────
  async function handlePaymentConfirm() {
    if (!txnId.trim()) {
      toast.error("Pehle apna number ya transaction ID dalein.");
      return;
    }
    if (!success) return;

    // 1. Send payment email via backend
    try {
      await fetch(
        apiUrl("/api/notify-payment"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ref:           success.ref,
            name:          success.name,
            phone:         success.phone,
            date:          success.date,
            time:          success.time,
            grandTotal:    success.grandTotal,
            paymentMethod: selectedPayment?.label ?? paymentMethod,
            txnId:         txnId.trim(),
          }),
        }
      );
    } catch {
      // silent — WhatsApp is backup
    }

    // 2. Also open WhatsApp to owner
    const waNumber = (import.meta.env.VITE_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
    if (waNumber) {
      const msg = encodeURIComponent(
        `💳 *Payment Received — ${success.ref}*\n` +
        `Method: ${selectedPayment?.label ?? paymentMethod}\n` +
        `TXN / Number: ${txnId}\n` +
        `Amount: Rs.${success.grandTotal.toLocaleString("en-PK")}\n` +
        `Customer: ${success.name} (${success.phone})\n` +
        `Appointment: ${success.date} @ ${success.time}`
      );
      window.open(`https://wa.me/${waNumber}?text=${msg}`, "_blank");
    }

    setPaymentConfirmed(true);
    toast.success("Payment details bhej di gayi — email aur WhatsApp dono!");
  }

  function resetSuccess() {
    setSuccess(null);
    setPaymentMethod(null);
    setTxnId("");
    setPaymentConfirmed(false);
  }

  return (
    <div className="pb-24 pt-8 md:pt-12">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <Badge variant="secondary">Online booking</Badge>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
              Apni visit plan karein
            </h1>
            <p className="mt-2 max-w-xl text-muted">
              Services cart mein daalen, total dekhein, slot choose karein.
            </p>
            {!whatsappConfigured && (
              <p className="mt-3 max-w-xl rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
                <strong className="text-amber-50">Auto WhatsApp:</strong> root folder mein{" "}
                <code className="rounded bg-black/40 px-1">.env</code> mein{" "}
                <code className="rounded bg-black/40 px-1">CALLMEBOT_API_KEY</code> aur server chalayein (
                <code className="rounded bg-black/40 px-1">npm run dev:full</code>).
              </p>
            )}
          </div>
          <Button variant="outline" asChild><Link to="/">Back to home</Link></Button>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start">
          <div className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle>Service menu</CardTitle>
                <CardDescription>Jo service chahiye &quot;Add&quot; dabayein.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {SERVICES.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
                    <div>
                      <p className="font-medium text-white">{s.name}</p>
                      <p className="text-xs text-muted">Rs. {s.price.toLocaleString("en-PK")}</p>
                    </div>
                    <Button size="sm" type="button" onClick={() => addOne(s.id)}>Add</Button>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />Date & time
                </CardTitle>
                <CardDescription>Slots 10:00 se 20:00 tak, 30 minute intervals.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <label htmlFor="visit-date" className="text-xs font-semibold uppercase tracking-widest text-muted">Appointment date</label>
                  <input id="visit-date" type="date" min={todayISO()} value={date}
                    onChange={(e) => { setDate(e.target.value); setTime(null); }}
                    className="mt-2 w-full max-w-xs rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none ring-primary/40 focus:ring-2" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted">Available slots</p>
                  <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                    {slots.map((t) => {
                      const state    = slotState(t);
                      const selected = time === t;
                      const disabled = state === "booked";
                      return (
                        <button key={t} type="button" disabled={disabled} onClick={() => setTime(t)}
                          className={`relative rounded-xl border px-2 py-3 text-xs font-medium transition-all md:text-sm ${
                            disabled ? "cursor-not-allowed border-white/5 bg-white/[0.02] text-muted/50 line-through"
                            : selected ? "border-primary bg-primary/15 text-white shadow-lg shadow-primary/20"
                            : "border-white/10 bg-white/[0.03] text-muted hover:border-primary/40 hover:text-white"}`}>
                          <span className="flex items-center justify-center gap-1">
                            <Clock className="h-3.5 w-3.5" />{t}
                          </span>
                          {disabled && <span className="mt-1 block text-[10px] font-normal uppercase tracking-wide text-destructive">Already Booked</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Your details</CardTitle>
                <CardDescription>Apna WhatsApp / mobile likhein.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-1">
                  <label className="text-xs font-semibold uppercase tracking-widest text-muted">Full name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm outline-none ring-primary/40 focus:ring-2"
                    placeholder="Masalan: Hassan Ali" />
                </div>
                <div className="md:col-span-1">
                  <label className="text-xs font-semibold uppercase tracking-widest text-muted">Phone</label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm outline-none ring-primary/40 focus:ring-2"
                    placeholder="03XXXXXXXXX" />
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-semibold uppercase tracking-widest text-muted">Notes</label>
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3}
                    className="mt-2 w-full resize-none rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm outline-none ring-primary/40 focus:ring-2"
                    placeholder="Barber preference, allergy, ya koi link..." />
                </div>
              </CardContent>
            </Card>
          </div>

          <aside className="lg:sticky lg:top-28">
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ShoppingBag className="h-5 w-5 text-primary" />Live cart
                </CardTitle>
                <CardDescription>Quantities, fees, and grand total.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {cartLines.length === 0 ? (
                  <p className="text-sm text-muted">Your cart is empty — add services from the menu.</p>
                ) : (
                  <ul className="space-y-3">
                    {cartLines.map(([id, qty]) => {
                      const s = getServiceById(id)!;
                      return (
                        <li key={id} className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-3">
                          <div>
                            <p className="text-sm font-medium text-white">{s.name}</p>
                            <p className="text-xs text-muted">Rs. {s.price.toLocaleString("en-PK")} each</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button type="button" size="icon" variant="ghost" className="h-8 w-8" onClick={() => setQty(id, qty - 1)}><Minus className="h-4 w-4" /></Button>
                            <span className="w-6 text-center text-sm tabular-nums">{qty}</span>
                            <Button type="button" size="icon" variant="ghost" className="h-8 w-8" onClick={() => setQty(id, qty + 1)}><Plus className="h-4 w-4" /></Button>
                            <Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => removeLine(id)}><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <div className="space-y-2 border-t border-white/10 pt-4 text-sm">
                  <div className="flex justify-between text-muted"><span>Subtotal</span><span className="tabular-nums text-white">Rs. {subtotal.toLocaleString("en-PK")}</span></div>
                  <div className="flex justify-between text-muted"><span>Tax ({Math.round(TAX_RATE * 100)}%)</span><span className="tabular-nums text-white">Rs. {tax.toLocaleString("en-PK")}</span></div>
                  <div className="flex justify-between text-muted"><span>Studio service fee</span><span className="tabular-nums text-white">Rs. {serviceFee.toLocaleString("en-PK")}</span></div>
                  <div className="flex justify-between border-t border-white/10 pt-3 font-display text-lg font-semibold text-white">
                    <span>Grand total</span>
                    <span className="tabular-nums text-primary">Rs. {grandTotal.toLocaleString("en-PK")}</span>
                  </div>
                </div>
                <Button type="button" className="w-full" disabled={!validBookingDate(date) || cartLines.length === 0 || !time} onClick={() => setConfirmOpen(true)}>
                  Review & confirm
                </Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>

      {/* ── Confirm modal ── */}
      <AnimatePresence>
        {confirmOpen && (
          <motion.div key="confirm" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div key="confirm-card" initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#0c0c0f] p-6 shadow-2xl">
              <h2 className="font-display text-xl font-semibold text-white">Confirm booking</h2>
              <p className="mt-2 text-sm text-muted">{date} · {time ?? "—"} · {name || "Guest"}</p>
              <ul className="mt-4 max-h-48 space-y-2 overflow-y-auto text-sm">
                {cartLines.map(([id, qty]) => {
                  const s = getServiceById(id)!;
                  return (
                    <li key={id} className="flex justify-between text-muted">
                      <span>{s.name} <span className="text-white">×{qty}</span></span>
                      <span>Rs. {(s.price * qty).toLocaleString("en-PK")}</span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 flex justify-between border-t border-white/10 pt-4 font-semibold text-white">
                Total due <span className="text-primary">Rs. {grandTotal.toLocaleString("en-PK")}</span>
              </p>
              <div className="mt-6 flex gap-3">
                <Button type="button" variant="outline" className="flex-1" disabled={submitting} onClick={() => setConfirmOpen(false)}>Edit</Button>
                <Button type="button" className="flex-1" disabled={submitting} onClick={handleConfirmBooking}>
                  {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Confirm"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Success + Payment modal ── */}
      <AnimatePresence>
        {success && (
          <motion.div key="success" className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-lg"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div key="success-card" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }}
              className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-primary/30 bg-gradient-to-b from-primary/15 to-[#0c0c0f] p-8 shadow-[0_30px_120px_-40px_rgba(201,169,98,0.55)]">

              {/* Header */}
              <div className="text-center">
                <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 260, damping: 18 }}>
                  <CheckCircle2 className="mx-auto h-14 w-14 text-primary" />
                </motion.div>
                <h2 className="mt-4 font-display text-2xl font-semibold text-white">Booking Confirm Ho Gayi!</h2>
                <p className="mt-2 text-sm text-muted">
                  Ref <span className="font-mono text-white">{success.ref}</span> · {success.date} @ {success.time}
                </p>
              </div>

              {/* ── Payment section ── */}
              {!paymentConfirmed ? (
                <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs font-semibold uppercase tracking-widest text-muted">💳 Payment Karein</p>
                    <span className="text-primary font-bold text-sm">Rs. {success.grandTotal.toLocaleString("en-PK")}</span>
                  </div>
                  <p className="text-xs text-zinc-400 mb-4">
                    Booking pakki karne ke liye advance payment karein — method chunein:
                  </p>

                  {/* Method buttons */}
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {PAYMENT_METHODS.map((m) => (
                      <button key={m.id} type="button" onClick={() => { setPaymentMethod(m.id); setTxnId(""); }}
                        className={`rounded-xl border px-2 py-2.5 text-xs font-semibold transition-all ${
                          paymentMethod === m.id
                            ? m.active + " text-white scale-[1.03]"
                            : "border-white/10 bg-white/[0.03] text-muted hover:border-white/20 hover:text-white"
                        }`}>
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {/* Account details */}
                  {selectedPayment && (
                    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                      className={`rounded-xl border p-3 ${selectedPayment.style}`}>
                      <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border mb-2 ${selectedPayment.badge}`}>
                        {selectedPayment.label}
                      </span>
                      <p className="text-white font-mono text-base font-semibold">{selectedPayment.number}</p>
                      <p className="text-xs text-zinc-400 mt-0.5">Account: {selectedPayment.title}</p>
                      <p className="text-xs text-zinc-500 mt-2">
                        Amount: <span className="text-white font-semibold">Rs. {success.grandTotal.toLocaleString("en-PK")}</span>
                      </p>
                    </motion.div>
                  )}

                  {/* TXN input + confirm button */}
                  {paymentMethod && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 space-y-3">
                      <div>
                        <label className="text-xs font-semibold uppercase tracking-widest text-muted">
                          Apna Number ya Transaction ID dalein
                        </label>
                        <input value={txnId} onChange={(e) => setTxnId(e.target.value)}
                          placeholder="03XXXXXXXXX ya TXN reference number"
                          className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white outline-none ring-primary/40 focus:ring-2 placeholder:text-zinc-600" />
                      </div>

                      {txnId.trim() && (
                        <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
                          <Button type="button" className="w-full" onClick={handlePaymentConfirm}>
                            ✓ Payment Confirm Karo
                          </Button>
                        </motion.div>
                      )}
                    </motion.div>
                  )}
                </div>
              ) : (
                /* ── Payment confirmed state ── */
                <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
                  className="mt-6 rounded-2xl border border-green-500/30 bg-green-500/10 p-5 text-center">
                  <div className="text-3xl mb-2">✅</div>
                  <p className="text-green-400 font-semibold text-base">Payment Details Bhej Di Gayi!</p>
                  <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                    Hum aap ki payment verify karenge aur appointment confirm karenge.
                    <br />Aap ko jald <span className="text-white font-medium">WhatsApp par message</span> aayega.
                  </p>
                  <div className="mt-3 rounded-xl bg-black/30 px-3 py-2 text-left">
                    <p className="text-xs text-zinc-500">Method: <span className="text-white">{selectedPayment?.label}</span></p>
                    <p className="text-xs text-zinc-500 mt-0.5">TXN/Number: <span className="text-white font-mono">{txnId}</span></p>
                    <p className="text-xs text-zinc-500 mt-0.5">Amount: <span className="text-primary font-semibold">Rs. {success.grandTotal.toLocaleString("en-PK")}</span></p>
                  </div>
                </motion.div>
              )}

              {/* WhatsApp button */}
              {(() => {
                const waUrl = buildWhatsAppBookingUrl(formatKarachiBookingMessage(success));
                return waUrl ? (
                  <Button className="mt-4 w-full gap-2 text-base" size="lg" asChild>
                    <a href={waUrl} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-5 w-5" />
                      WhatsApp par booking bhejein
                    </a>
                  </Button>
                ) : null;
              })()}

              <div className="mt-4 flex flex-col gap-2">
                <Button type="button" variant="outline" onClick={resetSuccess}>Dobara booking</Button>
                <Button variant="ghost" type="button" asChild><Link to="/">Home</Link></Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-[50vh] items-center justify-center text-muted">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    }>
      <BookingContent />
    </Suspense>
  );
}
