import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function buildFullPrompt({ topic, context, tone, slideCount }) {
  return `You are helping a busy, non-designer office employee build a clear, professional presentation. They often feel anxious about PowerPoint and need something that just works.

Topic / purpose: ${topic}
${context ? `Extra context they gave: ${context}` : ""}
Tone: ${tone}
Number of slides: ${slideCount}

Produce a slide-by-slide plan as STRICT JSON ONLY — no markdown fences, no preamble, no commentary. Output a JSON array. Each element is one slide with this shape:

{
  "layout": one of "title" | "bullets" | "twoColumn" | "bigStat" | "quote" | "comparison",
  "title": short slide title (max 8 words),
  "subtitle": optional short subtitle, used mainly on the title slide,
  "bullets": array of short strings (max 3-7 words each, used for "bullets" layout, max 5 items),
  "columnLeft": { "header": string, "items": array of short strings } (for "twoColumn"),
  "columnRight": { "header": string, "items": array of short strings } (for "twoColumn"),
  "stat": short string like "42%" or "3.2x" (for "bigStat"),
  "statLabel": short caption explaining the stat (for "bigStat"),
  "quote": a short, punchy line (for "quote"),
  "comparisonLeft": { "header": string, "items": array of strings },
  "comparisonRight": { "header": string, "items": array of strings },
  "icon": one of "target" | "growth" | "team" | "idea" | "calendar" | "money" | "check" | "warning" | "rocket" | "none" — pick whichever best fits each slide's content (use "none" sparingly),
  "notes": one sentence of speaker notes — what to actually say on this slide
}

Rules:
- First slide is always layout "title".
- Vary the layouts across slides — do not use "bullets" for every slide.
- Keep all text genuinely short. This is a presentation, not a document. Bullets must be fragments, not sentences.
- Make it specific to the topic given — no generic filler like "Introduction" or "Thank You" unless truly appropriate.
- Only include the fields relevant to each slide's layout; omit the rest.
- Return ONLY the JSON array, nothing else.`;
}

function buildSinglePrompt({ topic, context, tone, slide, position, total, instruction }) {
  return `You are helping a busy, non-designer office employee with one slide of a presentation. They often feel anxious about PowerPoint and need something that just works.

Overall presentation topic: ${topic}
${context ? `Extra context: ${context}` : ""}
Tone: ${tone}
This is slide ${position + 1} of ${total}.

Current version of this slide:
${JSON.stringify(slide)}

${instruction ? `The person's specific request for this slide: ${instruction}` : "Produce a fresh alternative take on this slide — same general purpose, different angle or wording."}

Return STRICT JSON ONLY — no markdown fences, no commentary — a single JSON object with this shape:

{
  "layout": one of "title" | "bullets" | "twoColumn" | "bigStat" | "quote" | "comparison",
  "title": short slide title (max 8 words),
  "subtitle": optional, mainly for title slides,
  "bullets": array of short fragments (max 5, for "bullets"),
  "columnLeft": { "header": string, "items": array of short strings } (for "twoColumn"),
  "columnRight": { "header": string, "items": array of short strings } (for "twoColumn"),
  "stat": short string like "42%" (for "bigStat"),
  "statLabel": short caption (for "bigStat"),
  "quote": punchy short line (for "quote"),
  "comparisonLeft": { "header": string, "items": array of strings },
  "comparisonRight": { "header": string, "items": array of strings },
  "icon": one of "target" | "growth" | "team" | "idea" | "calendar" | "money" | "check" | "warning" | "rocket" | "none" — pick whichever best fits this slide's content,
  "notes": one sentence of speaker notes
}

Keep this slide's layout the same as the current version unless the person's request implies otherwise. Only include fields relevant to the layout. Return ONLY the JSON object.`;
}

function extractJSON(raw, openChar, closeChar) {
  let cleaned = raw.trim();
  cleaned = cleaned.replace(/^```json\s*/i, "").replace(/^```\s*/, "").replace(/```\s*$/, "");
  const start = cleaned.indexOf(openChar);
  const end = cleaned.lastIndexOf(closeChar);
  if (start === -1 || end === -1) throw new Error("No JSON found in model output");
  return JSON.parse(cleaned.slice(start, end + 1));
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({
      error: "Server is missing ANTHROPIC_API_KEY. Add it in your hosting provider's environment variables.",
    });
  }

  try {
    const { mode } = req.body;

    if (mode === "full") {
      const { topic, context, tone, slideCount } = req.body;
      if (!topic || !String(topic).trim()) {
        return res.status(400).json({ error: "Missing topic" });
      }
      const prompt = buildFullPrompt({ topic, context, tone, slideCount });
      const message = await anthropic.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 2000,
        messages: [{ role: "user", content: prompt }],
      });
      const text = message.content.map((b) => (b.type === "text" ? b.text : "")).join("\n");
      const slides = extractJSON(text, "[", "]");
      return res.status(200).json({ slides });
    }

    if (mode === "single") {
      const { topic, context, tone, slide, position, total, instruction } = req.body;
      const prompt = buildSinglePrompt({ topic, context, tone, slide, position, total, instruction });
      const message = await anthropic.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 800,
        messages: [{ role: "user", content: prompt }],
      });
      const text = message.content.map((b) => (b.type === "text" ? b.text : "")).join("\n");
      const updatedSlide = extractJSON(text, "{", "}");
      return res.status(200).json({ slide: updatedSlide });
    }

    return res.status(400).json({ error: "Unknown mode" });
  } catch (err) {
    console.error("Generation error:", err);
    return res.status(500).json({ error: "Generation failed. Please try again." });
  }
}
