// ── Yeh code server/index.mjs mein add karo ──
// 1. TOP pe env variables ke saath yeh add karo:
//    const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY?.trim();

// 2. /api/notify-payment route ke BAAD yeh pura block add karo:

app.post("/api/suggest-hairstyle", async (req, res) => {
  const ip = String(req.ip || req.socket.remoteAddress || "unknown");
  if (!allow(ip)) return res.status(429).json({ error: "Too many requests" });

  if (!ANTHROPIC_API_KEY) {
    return res.status(503).json({ error: "ANTHROPIC_API_KEY not configured in .env" });
  }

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
              source: {
                type: "base64",
                media_type: mediaType || "image/jpeg",
                data: image,
              },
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
      "service": "exact service name from our menu above",
      "style": "specific style name (e.g. Low Skin Fade, French Crop, etc.)",
      "reason": "2-3 sentences in Hinglish explaining why this suits their face shape",
      "emoji": "one relevant emoji"
    },
    {
      "rank": 2,
      "service": "service name",
      "style": "style name",
      "reason": "reason in Hinglish",
      "emoji": "emoji"
    },
    {
      "rank": 3,
      "service": "service name",
      "style": "style name",
      "reason": "reason in Hinglish",
      "emoji": "emoji"
    }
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
      const parsed = JSON.parse(text);
      return res.json({ ok: true, ...parsed });
    } catch {
      // Try to extract JSON from text
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        return res.json({ ok: true, ...parsed });
      }
      return res.status(500).json({ error: "AI response parse failed", raw: text.slice(0, 500) });
    }
  } catch (e) {
    return res.status(502).json({
      error: "AI request failed",
      detail: String(e?.message || e).slice(0, 300),
    });
  }
});