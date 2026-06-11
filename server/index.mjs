/**
 * FadeCraft — notify backend.
 * Sends BOTH WhatsApp (CallMeBot) AND Email (Resend) on new booking.
 *
 * Setup:
 * 1) WhatsApp: +34 623 78 64 49 → send: I allow callmebot to send me messages
 * 2) Paste API key → CALLMEBOT_API_KEY
 * 3) CALLMEBOT_PHONE = your WhatsApp (+923...)
 * 4) RESEND_API_KEY  = from resend.com dashboard
 * 5) NOTIFY_EMAIL    = email where booking alerts go
 */
import "dotenv/config";
import express from "express";
import cors from "cors";
import { Resend } from "resend";

const PORT             = Number(process.env.PORT || 8787);
const CALLMEBOT_API_KEY = process.env.CALLMEBOT_API_KEY?.trim();
const CALLMEBOT_PHONE   = process.env.CALLMEBOT_PHONE?.trim();
const RESEND_API_KEY    = process.env.RESEND_API_KEY?.trim();
const NOTIFY_EMAIL      = process.env.NOTIFY_EMAIL?.trim();
const NOTIFY_SECRET     = process.env.NOTIFY_SECRET?.trim();

const resend = new Resend(RESEND_API_KEY);

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "48kb" }));

const allowed = (process.env.CORS_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowed.includes(origin)) return cb(null, true);
      return cb(null, false);
    },
  }),
);

/** Per-IP rate limit — 40 requests per rolling hour */
const hits = new Map();
function allow(ip) {
  const now = Date.now();
  const h = hits.get(ip) || { n: 0, t: now + 3_600_000 };
  if (now > h.t) {
    h.n = 0;
    h.t = now + 3_600_000;
  }
  h.n += 1;
  hits.set(ip, h);
  return h.n <= 40;
}

/* ── WhatsApp (CallMeBot) ────────────────────────────────── */
function buildWhatsAppMessage(body) {
  const lines = [
    `*FadeCraft — nai booking*`,
    `Ref: *${body.ref}*`,
    `Naam: ${body.name}`,
    `Mobile: ${body.phone}`,
    `Slot: ${body.date} @ ${body.time}`,
    ``,
    `*Services*`,
    ...(Array.isArray(body.lines) ? body.lines : []).map(
      (x) => `• ${x.name} ×${x.qty} — Rs.${Number(x.lineTotal).toLocaleString("en-PK")}`,
    ),
    ``,
    `Total: Rs.${Number(body.grandTotal).toLocaleString("en-PK")}`,
  ];
  if (body.notes) lines.push(``, `Notes: ${String(body.notes).slice(0, 800)}`);
  return lines.join("\n").slice(0, 3900);
}

async function sendWhatsApp(body) {
  if (!CALLMEBOT_API_KEY || !CALLMEBOT_PHONE) return { skipped: true };
  const url = new URL("https://api.callmebot.com/whatsapp.php");
  url.searchParams.set("source", "fadecraft-studio");
  url.searchParams.set("phone", CALLMEBOT_PHONE);
  url.searchParams.set("text", buildWhatsAppMessage(body));
  url.searchParams.set("apikey", CALLMEBOT_API_KEY);
  const r = await fetch(url.toString(), { method: "GET" });
  const raw = await r.text();
  if (!r.ok) throw new Error(`CallMeBot ${r.status}: ${raw.slice(0, 300)}`);
  return { ok: true, raw: raw.slice(0, 200) };
}

/* ── Email (Resend) ──────────────────────────────────────── */
function buildEmailHtml(b) {
  const serviceRows = (Array.isArray(b.lines) ? b.lines : [])
    .map(
      (x) => `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;font-size:14px;">${x.name}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;text-align:center;font-size:14px;">${x.qty}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;text-align:right;font-size:14px;">
          Rs.${Number(x.lineTotal).toLocaleString("en-PK")}
        </td>
      </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:20px;background:#f4f4f4;font-family:Arial,sans-serif;">
  <div style="max-width:540px;margin:0 auto;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 2px 16px rgba(0,0,0,0.10);">
    <div style="background:#111;padding:28px 32px;">
      <h1 style="margin:0;color:#fff;font-size:22px;">💈 FadeCraft — Nai Booking</h1>
      <p style="margin:6px 0 0;color:#888;font-size:13px;">Ref: <strong style="color:#ccc;">${b.ref}</strong></p>
    </div>
    <div style="padding:28px 32px 0;">
      <table style="width:100%;border-collapse:collapse;margin-bottom:28px;">
        <tr>
          <td style="padding:7px 0;color:#888;font-size:13px;width:80px;">Naam</td>
          <td style="padding:7px 0;font-weight:700;font-size:15px;">${b.name}</td>
        </tr>
        <tr>
          <td style="padding:7px 0;color:#888;font-size:13px;">Mobile</td>
          <td style="padding:7px 0;font-size:14px;">${b.phone}</td>
        </tr>
        <tr>
          <td style="padding:7px 0;color:#888;font-size:13px;">Date</td>
          <td style="padding:7px 0;font-weight:600;font-size:14px;">${b.date}</td>
        </tr>
        <tr>
          <td style="padding:7px 0;color:#888;font-size:13px;">Time</td>
          <td style="padding:7px 0;font-weight:600;font-size:14px;">${b.time}</td>
        </tr>
      </table>
      <p style="margin:0 0 10px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#999;">Services</p>
      <table style="width:100%;border-collapse:collapse;border:1px solid #f0f0f0;border-radius:6px;overflow:hidden;">
        <thead>
          <tr style="background:#f8f8f8;">
            <th style="padding:10px 14px;text-align:left;font-size:12px;font-weight:600;color:#666;">Service</th>
            <th style="padding:10px 14px;text-align:center;font-size:12px;font-weight:600;color:#666;">Qty</th>
            <th style="padding:10px 14px;text-align:right;font-size:12px;font-weight:600;color:#666;">Amount</th>
          </tr>
        </thead>
        <tbody>${serviceRows}</tbody>
        <tfoot>
          <tr style="background:#f8f8f8;border-top:2px solid #111;">
            <td colspan="2" style="padding:12px 14px;font-weight:700;font-size:15px;">Total</td>
            <td style="padding:12px 14px;text-align:right;font-weight:700;font-size:18px;color:#111;">
              Rs.${Number(b.grandTotal).toLocaleString("en-PK")}
            </td>
          </tr>
        </tfoot>
      </table>
      ${b.notes ? `<div style="margin:20px 0 0;padding:14px 16px;background:#fafafa;border-left:3px solid #111;border-radius:4px;font-size:13px;color:#555;line-height:1.5;"><strong>Notes:</strong> ${String(b.notes).slice(0, 800)}</div>` : ""}
    </div>
    <div style="padding:24px 32px;margin-top:28px;border-top:1px solid #f0f0f0;text-align:center;">
      <p style="margin:0;color:#ccc;font-size:12px;">FadeCraft Studio — automated booking alert</p>
    </div>
  </div>
</body>
</html>`;
}

async function sendEmail(body) {
  if (!RESEND_API_KEY || !NOTIFY_EMAIL) return { skipped: true };
  const { error } = await resend.emails.send({
    from: "FadeCraft Bookings <onboarding@resend.dev>",
    to: NOTIFY_EMAIL,
    subject: `💈 New Booking — ${body.name} | ${body.date} @ ${body.time} | Ref ${body.ref}`,
    html: buildEmailHtml(body),
  });
  if (error) throw new Error(error.message);
  return { ok: true };
}

/* ── Routes ─────────────────────────────────────────────── */
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    whatsappReady: Boolean(CALLMEBOT_API_KEY && CALLMEBOT_PHONE),
    emailReady: Boolean(RESEND_API_KEY && NOTIFY_EMAIL),
  });
});

app.post("/api/notify-booking", async (req, res) => {
  const ip = String(req.ip || req.socket.remoteAddress || "unknown");
  if (!allow(ip)) {
    return res.status(429).json({ error: "Too many requests" });
  }

  if (NOTIFY_SECRET) {
    const got = String(req.headers["x-notify-secret"] || "");
    if (got !== NOTIFY_SECRET) {
      return res.status(401).json({ error: "Unauthorized" });
    }
  }

  const b = req.body || {};
  const required = ["ref", "date", "time", "name", "phone", "grandTotal"];
  for (const k of required) {
    if (b[k] === undefined || b[k] === null || b[k] === "") {
      return res.status(400).json({ error: `Missing field: ${k}` });
    }
  }
  if (!Array.isArray(b.lines) || b.lines.length === 0) {
    return res.status(400).json({ error: "lines required" });
  }

  // Fire both together — neither blocks the other
  const [wa, em] = await Promise.allSettled([
    sendWhatsApp(b),
    sendEmail(b),
  ]);

  const waOk = wa.status === "fulfilled";
  const emOk = em.status === "fulfilled";

  // At least one must succeed (or both skipped = not configured)
  if (!waOk && !emOk) {
    return res.status(502).json({
      error: "Both notifications failed",
      whatsapp: wa.reason?.message,
      email: em.reason?.message,
    });
  }

  return res.json({
    ok: true,
    whatsapp: waOk ? wa.value : { error: wa.reason?.message },
    email:    emOk ? em.value : { error: em.reason?.message },
  });
});

/* ── Start ───────────────────────────────────────────────── */
app.listen(PORT, () => {
  console.log(`[fadecraft] Server:    http://127.0.0.1:${PORT}`);
  console.log(`[fadecraft] WhatsApp:  ${CALLMEBOT_API_KEY && CALLMEBOT_PHONE ? "✓ configured" : "✗ not configured"}`);
  console.log(`[fadecraft] Email:     ${RESEND_API_KEY && NOTIFY_EMAIL ? `✓ → ${NOTIFY_EMAIL}` : "✗ not configured"}`);
});