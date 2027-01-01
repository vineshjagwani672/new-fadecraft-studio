import { todayISO, validBookingDate } from "@/lib/bookingDate.mjs";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, Send, X } from "lucide-react";
import { SERVICES, getServiceById } from "@/data/services";
import { generateTimeSlots } from "@/lib/booking-utils";
import { notifyOwnerViaBackend } from "@/lib/whatsapp";
import { supabase } from "@/lib/supabase";

const WHATSAPP_NUMBER = "923153516936";

type Step =
  | "welcome" | "name" | "phone" | "service"
  | "date"    | "time"  | "confirm" | "done";

type Opt = { label: string; value: string };

type Message = {
  id: number;
  from: "bot" | "user";
  text: string;
  options?: Opt[];
  inputType?: "text" | "phone" | "date";
};

type BookingData = {
  name: string;
  phone: string;
  serviceId: string;
  serviceName: string;
  price: number;
  date: string;
  time: string;
};

let _id = 0;
const uid = () => ++_id;



export function ChatWidget() {
  const [open,       setOpen]       = useState(false);
  const [messages,   setMessages]   = useState<Message[]>([]);
  const [step,       setStep]       = useState<Step>("welcome");
  const [input,      setInput]      = useState("");
  const [booking,    setBooking]    = useState<Partial<BookingData>>({});
  const [submitting, setSubmitting] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const slots = generateTimeSlots();

  /* ── helpers ──────────────────────────────────────────── */
  const push = (msg: Omit<Message, "id">) =>
    setMessages((p) => [...p, { ...msg, id: uid() }]);

  const bot = (
    text: string,
    options?: Opt[],
    inputType?: Message["inputType"],
    delay = 400,
  ) =>
    setTimeout(
      () => push({ from: "bot", text, options, inputType }),
      delay,
    );

  const user = (text: string) => push({ from: "user", text });

  /* ── init ─────────────────────────────────────────────── */
  useEffect(() => {
    if (open && messages.length === 0) {
      bot(
        "Assalam Alaikum! 💈 FadeCraft Studio mein khush aamdeed.\nMain aapki booking mein help kar sakta hoon.",
        [
          { label: "📅 Booking karein",          value: "book"      },
          { label: "💬 WhatsApp pe baat karein", value: "whatsapp"  },
        ],
        undefined,
        300,
      );
    }
  }, [open]); // eslint-disable-line

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  /* ── restart ──────────────────────────────────────────── */
  function restart() {
    setMessages([]);
    setStep("welcome");
    setBooking({});
    setInput("");
    bot(
      "Assalam Alaikum! 💈 FadeCraft Studio mein khush aamdeed.\nMain aapki booking mein help kar sakta hoon.",
      [
        { label: "📅 Booking karein",          value: "book"     },
        { label: "💬 WhatsApp pe baat karein", value: "whatsapp" },
      ],
      undefined,
      300,
    );
  }

  /* ── confirm + API call ───────────────────────────────── */
  async function confirmBooking(b: Partial<BookingData>) {
    if (!b.name || !b.phone || !b.serviceId || !b.date || !b.time) return;
    user("✅ Confirm");
    setSubmitting(true);

    const ref = `FC-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const payload = {
      ref,
      name:       b.name,
      phone:      b.phone,
      date:       b.date,
      time:       b.time,
      notes:      "Chatbot se booking",
      lines:      [{ name: b.serviceName!, qty: 1, lineTotal: b.price! }],
      grandTotal: b.price!,
    };

    const result = await notifyOwnerViaBackend(payload);
    let fallbackSaved = false;

    if (!result.ok) {
      const { error } = await supabase.from("bookings").insert({
        ref,
        name: b.name,
        phone: b.phone,
        date: b.date,
        time: b.time,
        lines: payload.lines,
        grand_total: b.price!,
        notes: payload.notes,
        status: "pending",
      });
      fallbackSaved = !error;
    }

    setSubmitting(false);
    setStep("done");

    if (result.ok || fallbackSaved) {
      const message = [
        "FadeCraft — AI Chat se nai booking",
        `Ref: ${ref}`,
        `Naam: ${b.name}`,
        `Mobile: ${b.phone}`,
        `Service: ${b.serviceName}`,
        `Slot: ${b.date} @ ${b.time}`,
        `Total: Rs.${b.price!.toLocaleString("en-PK")}`,
      ].join("\n");

      bot(
        `🎉 Booking ho gayi!\n\nRef: ${ref}\n\nHum aapko jald confirm karenge.\nShukriya FadeCraft choose karne ka! 💈`,
        [
          {
            label: "💬 WhatsApp par bhejein",
            value: `wa:${encodeURIComponent(message)}`,
          },
          { label: "🔄 Nai Booking", value: "restart" },
        ],
      );
    } else {
      bot(
        "Maafi chahiye, kuch masla aa gaya.\nWhatsApp pe contact karein.",
        [
          { label: "💬 WhatsApp",    value: "whatsapp" },
          { label: "🔄 Dobara koshish", value: "restart"  },
        ],
      );
    }
  }

  /* ── show confirm summary ─────────────────────────────── */
  function showConfirm(b: Partial<BookingData>) {
    bot(
      `📋 Booking Summary\n\n` +
      `👤 Naam:    ${b.name}\n` +
      `📱 Phone:   ${b.phone}\n` +
      `💇 Service: ${b.serviceName}\n` +
      `📅 Date:    ${b.date}\n` +
      `⏰ Time:    ${b.time}\n` +
      `💰 Total:   Rs.${(b.price ?? 0).toLocaleString("en-PK")}\n\n` +
      `Confirm karo?`,
      [
        { label: "✅ Confirm",  value: "confirm"  },
        { label: "🔄 Wapas",   value: "restart"  },
      ],
    );
  }

  /* ── option buttons ───────────────────────────────────── */
  function handleOption(value: string) {
    if (value.startsWith("wa:")) {
      const message = decodeURIComponent(value.slice(3));
      user("💬 WhatsApp par booking bheji");
      window.open(
        `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,
        "_blank",
        "noopener,noreferrer",
      );
      return;
    }

    if (value === "whatsapp") {
      user("💬 WhatsApp pe baat karein");
      window.open(`https://wa.me/${WHATSAPP_NUMBER}`, "_blank");
      return;
    }
    if (value === "restart") { restart(); return; }

    if (value === "book") {
      user("📅 Booking karein");
      setStep("name");
      bot("Aapka naam batayein:", undefined, "text");
      return;
    }

    if (value === "confirm") {
      void confirmBooking(booking);
      return;
    }

    /* service selected */
    if (step === "service") {
      const svc = getServiceById(value);
      if (!svc) return;
      user(`${svc.name} — Rs.${svc.price.toLocaleString("en-PK")}`);
      const updated = { ...booking, serviceId: svc.id, serviceName: svc.name, price: svc.price };
      setBooking(updated);
      setStep("date");
      bot("Kab aana chahte hain?", undefined, "date");
      return;
    }

    /* time slot selected */
    if (step === "time") {
      user(`⏰ ${value}`);
      const updated = { ...booking, time: value };
      setBooking(updated);
      setStep("confirm");
      showConfirm(updated);
      return;
    }
  }

  /* ── text / phone submit ──────────────────────────────── */
  function handleInputSubmit() {
    const val = input.trim();
    if (!val) return;
    setInput("");

    if (step === "name") {
      user(val);
      setBooking((p) => ({ ...p, name: val }));
      setStep("phone");
      bot("Aapka WhatsApp number? (03XXXXXXXXX):", undefined, "phone");
      return;
    }

    if (step === "phone") {
      if (val.replace(/\D/g, "").length < 10) {
        bot("Sahi number dalein (maslan: 03153516936):", undefined, "phone");
        return;
      }
      user(val);
      setBooking((p) => ({ ...p, phone: val }));
      setStep("service");
      bot(
        "Konsi service chahiye?",
        SERVICES.map((s) => ({
          label: `${s.name} — Rs.${s.price.toLocaleString("en-PK")}`,
          value: s.id,
        })),
      );
      return;
    }
  }

  /* ── date input ───────────────────────────────────────── */
  function handleDate(val: string) {
    if (!validBookingDate(val)) return;
    user(val);
    setBooking((p) => ({ ...p, date: val }));
    setStep("time");
    bot(
      "Konsa time slot prefer karein?",
      slots.map((t) => ({ label: t, value: t })),
    );
    setInput("");
  }

  const lastMsg    = messages[messages.length - 1];
  const showInput  = lastMsg?.inputType === "text" || lastMsg?.inputType === "phone";
  const showDate   = lastMsg?.inputType === "date";

  return (
    <>
      {/* ── Floating button ── */}
      <AnimatePresence>
        {!open && (
          <motion.button
            key="fab"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={() => setOpen(true)}
            className="fixed bottom-6 right-6 z-[200] flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] shadow-xl shadow-green-500/30 hover:bg-[#1fba5a] transition-transform hover:scale-110"
            aria-label="Open chat"
          >
            <MessageCircle className="h-7 w-7 text-white" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* ── Chat window ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="chat"
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            className="fixed bottom-6 right-6 z-[200] flex w-[340px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 shadow-2xl"
            style={{ height: 520 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 bg-zinc-900 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/20 text-lg">
                  💈
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">FadeCraft Studio</p>
                  <p className="text-[11px] text-green-400">● Online — Booking Assistant</p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-zinc-500 hover:bg-white/10 hover:text-white transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-2 ${msg.from === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      msg.from === "user"
                        ? "rounded-tr-sm bg-primary text-black"
                        : "rounded-tl-sm bg-zinc-800 text-white"
                    }`}
                  >
                    {msg.text}
                  </div>

                  {msg.options && (
                    <div className="flex max-w-[88%] flex-wrap gap-1.5">
                      {msg.options.map((opt) => (
                        <button
                          key={opt.value}
                          disabled={submitting}
                          onClick={() => handleOption(opt.value)}
                          className="rounded-xl border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition hover:bg-primary/20 disabled:opacity-40"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {submitting && (
                <div className="flex items-start">
                  <div className="rounded-2xl rounded-tl-sm bg-zinc-800 px-3.5 py-2.5 text-sm text-zinc-400">
                    Booking save ho rahi hai...
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Text / Phone input */}
            {showInput && (
              <div className="flex gap-2 border-t border-white/10 p-3">
                <input
                  autoFocus
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleInputSubmit()}
                  placeholder={
                    lastMsg?.inputType === "phone"
                      ? "03XXXXXXXXX"
                      : "Yahan likhein..."
                  }
                  className="flex-1 rounded-xl border border-white/10 bg-zinc-800 px-3 py-2 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-primary/50"
                />
                <button
                  onClick={handleInputSubmit}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-black transition hover:bg-primary/80"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Date input */}
            {showDate && (
              <div className="border-t border-white/10 p-3">
                <input
                  type="date"
                  min={todayISO()}
                  onChange={(e) => {
                    if (e.target.reportValidity()) handleDate(e.target.value);
                  }}
                  className="w-full rounded-xl border border-white/10 bg-zinc-800 px-3 py-2 text-sm text-white outline-none focus:border-primary/50"
                />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}