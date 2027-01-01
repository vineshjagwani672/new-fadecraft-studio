import { validBookingDate } from "../src/lib/bookingDate.mjs";
import "dotenv/config";
import express from "express";
import cors from "cors";
import { Resend } from "resend";
import { createClient } from "@supabase/supabase-js";
import ws from "ws";

const PORT                = Number(process.env.PORT || 8787);
const CALLMEBOT_API_KEY   = process.env.CALLMEBOT_API_KEY?.trim();
const CALLMEBOT_PHONE     = process.env.CALLMEBOT_PHONE?.trim();
const RESEND_API_KEY      = process.env.RESEND_API_KEY?.trim();
const NOTIFY_EMAIL        = process.env.NOTIFY_EMAIL?.trim();
const NOTIFY_SECRET       = process.env.NOTIFY_SECRET?.trim();
const SUPABASE_URL        = process.env.SUPABASE_URL?.trim();
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY?.trim();
const ANTHROPIC_API_KEY   = process.env.ANTHROPIC_API_KEY?.trim();

const resend   = new Resend(RESEND_API_KEY);
const supabase = SUPABASE_URL && SUPABASE_SERVICE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, { realtime: { transport: ws } })
  : null;

const app = express();
app.disable("x-powered-by");

const defaultCorsOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://new-fadecraft-studio.vercel.app",
];

const allowed = (process.env.CORS_ORIGIN || defaultCorsOrigins.join(","))
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""))
  .filter(Boolean);

const corsOptions = {
  origin(origin, cb) {
    const cleanOrigin = origin?.replace(/\/$/, "");
    if (!cleanOrigin || allowed.includes("*") || allowed.includes(cleanOrigin)) return cb(null, true);
    return cb(null, false);
  },
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-notify-secret"],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.use(express.json({ limit: "10mb" }));

const hits = new Map();
function allow(ip) {
  const now = Date.now();
  const h = hits.get(ip) || { n: 0, t: now + 3_600_000 };
  if (now > h.t) { h.n = 0; h.t = now + 3_600_000; }
  h.n += 1;
  hits.set(ip, h);
  return h.n <= 40;
}

/* ── Supabase ── */
async function saveBooking(b) {
  if (!supabase) return { skipped: true };
  const { error } = await supabase.from("bookings").insert({
    ref: b.ref, name: b.name, phone: b.phone,
    date: b.date, time: b.time, lines: b.lines,
    grand_total: Number(b.grandTotal), notes: b.notes || null,
  });
  if (error) throw new Error(error.message);
  return { ok: true };
}

/* ── WhatsApp ── */
function buildWhatsAppMessage(b) {
  const lines = [
    `*FadeCraft — nai booking*`,
    `Ref: *${b.ref}*`,
    `Naam: ${b.name}`,
    `Mobile: ${b.phone}`,
    `Slot: ${b.date} @ ${b.time}`,
    ``,
    `*Services*`,
    ...(Array.isArray(b.lines) ? b.lines : []).map(
      (x) => `• ${x.name} ×${x.qty} — Rs.${Number(x.lineTotal).toLocaleString("en-PK")}`,
    ),
    ``,
    `Total: Rs.${Number(b.grandTotal).toLocaleString("en-PK")}`,
  ];
  if (b.notes) lines.push(``, `Notes: ${String(b.notes).slice(0, 800)}`);
  return lines.join("\n").slice(0, 3900);
}

async function sendWhatsApp(b) {
  if (!CALLMEBOT_API_KEY || !CALLMEBOT_PHONE) return { skipped: true };
  const url = new URL("https://api.callmebot.com/whatsapp.php");
  url.searchParams.set("source", "fadecraft-studio");
  url.searchParams.set("phone", CALLMEBOT_PHONE);
  url.searchParams.set("text", buildWhatsAppMessage(b));
  url.searchParams.set("apikey", CALLMEBOT_API_KEY);
  const r = await fetch(url.toString(), { method: "GET" });
  const raw = await r.text();
  if (!r.ok) throw new Error(`CallMeBot ${r.status}: ${raw.slice(0, 300)}`);
  return { ok: true, raw: raw.slice(0, 200) };
}

/* ── Booking Email ── */
function buildBookingEmailHtml(b) {
  const serviceRows = (Array.isArray(b.lines) ? b.lines : []).map((x) => `
    <tr>
      <td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;font-size:14px;">${x.name}</td>
      <td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;text-align:center;font-size:14px;">${x.qty}</td>
      <td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;text-align:right;font-size:14px;">Rs.${Number(x.lineTotal).toLocaleString("en-PK")}</td>
    </tr>`).join("");

  return `<!DOCTYPE html><html lang="en"><body style="margin:0;padding:20px;background:#f4f4f4;font-family:Arial,sans-serif;">
  <div style="max-width:540px;margin:0 auto;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 2px 16px rgba(0,0,0,0.10);">
    <div style="background:#111;padding:28px 32px;">
      <h1 style="margin:0;color:#fff;font-size:22px;">💈 FadeCraft — Nai Booking</h1>
      <p style="margin:6px 0 0;color:#888;font-size:13px;">Ref: <strong style="color:#ccc;">${b.ref}</strong></p>
    </div>
    <div style="padding:28px 32px 0;">
      <table style="width:100%;border-collapse:collapse;margin-bottom:28px;">
        <tr><td style="padding:7px 0;color:#888;font-size:13px;width:80px;">Naam</td><td style="padding:7px 0;font-weight:700;font-size:15px;">${b.name}</td></tr>
        <tr><td style="padding:7px 0;color:#888;font-size:13px;">Mobile</td><td style="padding:7px 0;font-size:14px;">${b.phone}</td></tr>
        <tr><td style="padding:7px 0;color:#888;font-size:13px;">Date</td><td style="padding:7px 0;font-weight:600;font-size:14px;">${b.date}</td></tr>
        <tr><td style="padding:7px 0;color:#888;font-size:13px;">Time</td><td style="padding:7px 0;font-weight:600;font-size:14px;">${b.time}</td></tr>
      </table>
      <p style="margin:0 0 10px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#999;">Services</p>
      <table style="width:100%;border-collapse:collapse;border:1px solid #f0f0f0;border-radius:6px;overflow:hidden;">
        <thead><tr style="background:#f8f8f8;">
          <th style="padding:10px 14px;text-align:left;font-size:12px;font-weight:600;color:#666;">Service</th>
          <th style="padding:10px 14px;text-align:center;font-size:12px;font-weight:600;color:#666;">Qty</th>
          <th style="padding:10px 14px;text-align:right;font-size:12px;font-weight:600;color:#666;">Amount</th>
        </tr></thead>
        <tbody>${serviceRows}</tbody>
        <tfoot><tr style="background:#f8f8f8;border-top:2px solid #111;">
          <td colspan="2" style="padding:12px 14px;font-weight:700;font-size:15px;">Total</td>
          <td style="padding:12px 14px;text-align:right;font-weight:700;font-size:18px;color:#111;">Rs.${Number(b.grandTotal).toLocaleString("en-PK")}</td>
        </tr></tfoot>
      </table>
      ${b.notes ? `<div style="margin:20px 0 0;padding:14px 16px;background:#fafafa;border-left:3px solid #111;border-radius:4px;font-size:13px;color:#555;"><strong>Notes:</strong> ${String(b.notes).slice(0, 800)}</div>` : ""}
      <div style="margin:24px 0 0;padding:14px 16px;background:#fff8e6;border-left:3px solid #f59e0b;border-radius:4px;">
        <p style="margin:0;font-size:13px;color:#92400e;font-weight:600;">⏳ Payment Pending</p>
        <p style="margin:4px 0 0;font-size:12px;color:#b45309;">Customer ne abhi payment confirm nahi ki. Jab karega, alag email aayegi.</p>
      </div>
    </div>
    <div style="padding:24px 32px;margin-top:28px;border-top:1px solid #f0f0f0;text-align:center;">
      <p style="margin:0;color:#ccc;font-size:12px;">FadeCraft Studio — automated booking alert</p>
    </div>
  </div></body></html>`;
}

/* ── Payment Email ── */
function buildPaymentEmailHtml(p) {
  return `<!DOCTYPE html><html lang="en"><body style="margin:0;padding:20px;background:#f4f4f4;font-family:Arial,sans-serif;">
  <div style="max-width:540px;margin:0 auto;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 2px 16px rgba(0,0,0,0.10);">
    <div style="background:#166534;padding:28px 32px;">
      <h1 style="margin:0;color:#fff;font-size:22px;">💳 Payment Received</h1>
      <p style="margin:6px 0 0;color:#bbf7d0;font-size:13px;">Ref: <strong>${p.ref}</strong></p>
    </div>
    <div style="padding:28px 32px;">
      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
        <p style="margin:0 0 12px;font-size:11px;font-weight:700;text-transform:uppercase;color:#15803d;">Payment Details</p>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <tr><td style="padding:5px 0;color:#6b7280;width:130px;">Method</td><td style="padding:5px 0;font-weight:700;color:#111;">${p.paymentMethod}</td></tr>
          <tr><td style="padding:5px 0;color:#6b7280;">TXN / Number</td><td style="padding:5px 0;font-weight:700;color:#111;font-family:monospace;">${p.txnId}</td></tr>
          <tr><td style="padding:5px 0;color:#6b7280;">Amount</td><td style="padding:5px 0;font-weight:700;font-size:17px;color:#166534;">Rs.${Number(p.grandTotal).toLocaleString("en-PK")}</td></tr>
        </table>
      </div>
      <p style="margin:0 0 10px;font-size:11px;font-weight:700;text-transform:uppercase;color:#999;">Booking Info</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:24px;">
        <tr><td style="padding:6px 0;color:#888;width:80px;">Naam</td><td style="padding:6px 0;font-weight:700;">${p.name}</td></tr>
        <tr><td style="padding:6px 0;color:#888;">Mobile</td><td style="padding:6px 0;">${p.phone}</td></tr>
        <tr><td style="padding:6px 0;color:#888;">Date</td><td style="padding:6px 0;font-weight:600;">${p.date}</td></tr>
        <tr><td style="padding:6px 0;color:#888;">Time</td><td style="padding:6px 0;font-weight:600;">${p.time}</td></tr>
      </table>
      <div style="background:#fef9c3;border-left:3px solid #ca8a04;border-radius:4px;padding:12px 16px;">
        <p style="margin:0;font-size:13px;color:#92400e;">⚠️ Payment verify karein aur customer ko WhatsApp pe appointment confirm karein.</p>
      </div>
    </div>
    <div style="padding:20px 32px;border-top:1px solid #f0f0f0;text-align:center;">
      <p style="margin:0;color:#ccc;font-size:12px;">FadeCraft Studio — payment alert</p>
    </div>
  </div></body></html>`;
}

async function sendEmail(b) {
  if (!RESEND_API_KEY || !NOTIFY_EMAIL) return { skipped: true };
  const { error } = await resend.emails.send({
    from: "FadeCraft Bookings <onboarding@resend.dev>",
    to: NOTIFY_EMAIL,
    subject: `💈 New Booking — ${b.name} | ${b.date} @ ${b.time} | Ref ${b.ref}`,
    html: buildBookingEmailHtml(b),
  });
  if (error) throw new Error(error.message);
  return { ok: true };
}

async function sendPaymentEmail(p) {
  if (!RESEND_API_KEY || !NOTIFY_EMAIL) return { skipped: true };
  const { error } = await resend.emails.send({
    from: "FadeCraft Bookings <onboarding@resend.dev>",
    to: NOTIFY_EMAIL,
    subject: `💳 Payment Received — ${p.name} | ${p.paymentMethod} | Ref ${p.ref}`,
    html: buildPaymentEmailHtml(p),
  });
  if (error) throw new Error(error.message);
  return { ok: true };
}

/* ── Routes ── */
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    supabaseReady:   Boolean(supabase),
    whatsappReady:   Boolean(CALLMEBOT_API_KEY && CALLMEBOT_PHONE),
    emailReady:      Boolean(RESEND_API_KEY && NOTIFY_EMAIL),
    aiReady:         Boolean(ANTHROPIC_API_KEY),
  });
});

app.post("/api/notify-booking", async (req, res) => {
  const ip = String(req.ip || req.socket.remoteAddress || "unknown");
  if (!allow(ip)) return res.status(429).json({ error: "Too many requests" });
  if (NOTIFY_SECRET) {
    const got = String(req.headers["x-notify-secret"] || "");
    if (got !== NOTIFY_SECRET) return res.status(401).json({ error: "Unauthorized" });
  }
  const b = req.body || {};
  for (const k of ["ref", "date", "time", "name", "phone", "grandTotal"]) {
    if (b[k] === undefined || b[k] === null || b[k] === "")
      return res.status(400).json({ error: `Missing field: ${k}` });
  }
  if (!validBookingDate(b.date))
    return res.status(400).json({ error: "Choose today or a future date." });
  if (!Array.isArray(b.lines) || b.lines.length === 0)
    return res.status(400).json({ error: "lines required" });

  const [db, wa, em] = await Promise.allSettled([saveBooking(b), sendWhatsApp(b), sendEmail(b)]);
  if (db.status === "rejected")
    return res.status(500).json({ error: "DB save failed", detail: db.reason?.message });
  return res.json({
    ok: true,
    saved:    db.value,
    whatsapp: wa.status === "fulfilled" ? wa.value : { error: wa.reason?.message },
    email:    em.status === "fulfilled" ? em.value : { error: em.reason?.message },
  });
});

app.post("/api/notify-payment", async (req, res) => {
  const ip = String(req.ip || req.socket.remoteAddress || "unknown");
  if (!allow(ip)) return res.status(429).json({ error: "Too many requests" });
  const p = req.body || {};
  for (const k of ["ref", "name", "phone", "date", "time", "grandTotal", "paymentMethod", "txnId"]) {
    if (!p[k] && p[k] !== 0) return res.status(400).json({ error: `Missing field: ${k}` });
  }
  try {
    const result = await sendPaymentEmail(p);
    return res.json({ ok: true, email: result });
  } catch (e) {
    return res.status(502).json({ error: "Payment email failed", detail: String(e?.message || e) });
  }
});

app.post("/api/suggest-hairstyle", async (req, res) => {
  const ip = String(req.ip || req.socket.remoteAddress || "unknown");
  if (!allow(ip)) return res.status(429).json({ error: "Too many requests" });
  if (!ANTHROPIC_API_KEY) return res.status(503).json({ error: "ANTHROPIC_API_KEY not configured" });

  const { image, mediaType } = req.body || {};
  if (!image) return res.status(400).json({ error: "image required" });

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1024,
        messages: [{
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: mediaType || "image/jpeg", data: image },
            },
            {
              type: "text",
              text: `You are a professional barber consultant at FadeCraft Studio, Karachi's premium barbershop.

Analyze this person's face shape and suggest the best hairstyles.
Respond in friendly Hinglish (Urdu/English mix like Pakistanis speak naturally).

Our services menu:
- Skin Fade
- Classic Haircut
- Beard Trim & Shape
- Hair Wash
- Head Massage
- Hot Towel Shave

IMPORTANT: Respond ONLY with valid JSON, no markdown, no extra text:
{
  "faceShape": "face shape in English (Oval/Round/Square/Heart/Diamond)",
  "suggestions": [
    {
      "rank": 1,
      "service": "exact service name from our menu",
      "style": "specific style name e.g. Low Skin Fade, French Crop etc",
      "reason": "2-3 sentences in Hinglish why this suits their face",
      "emoji": "one emoji"
    },
    { "rank": 2, "service": "...", "style": "...", "reason": "...", "emoji": "..." },
    { "rank": 3, "service": "...", "style": "...", "reason": "...", "emoji": "..." }
  ]
}`,
            },
          ],
        }],
      }),
    });

    const data = await r.json();
    const text = data.content?.[0]?.text ?? "{}";

    try {
      return res.json({ ok: true, ...JSON.parse(text) });
    } catch {
      const match = text.match(/\{[\s\S]*\}/);
      if (match) return res.json({ ok: true, ...JSON.parse(match[0]) });
      return res.status(500).json({ error: "AI response parse failed" });
    }
  } catch (e) {
    return res.status(502).json({ error: "AI request failed", detail: String(e?.message || e).slice(0, 300) });
  }
});

/* ── Start ── */
app.listen(PORT, () => {
  console.log(`[fadecraft] Server:    http://127.0.0.1:${PORT}`);
  console.log(`[fadecraft] Supabase:  ${supabase ? "✓ connected" : "✗ not configured"}`);
  console.log(`[fadecraft] WhatsApp:  ${CALLMEBOT_API_KEY && CALLMEBOT_PHONE ? "✓ configured" : "✗ not configured"}`);
  console.log(`[fadecraft] Email:     ${RESEND_API_KEY && NOTIFY_EMAIL ? `✓ → ${NOTIFY_EMAIL}` : "✗ not configured"}`);
  console.log(`[fadecraft] AI:        ${ANTHROPIC_API_KEY ? "✓ configured" : "✗ not configured"}`);
});
