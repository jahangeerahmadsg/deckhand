import React, { useState } from "react";
import Head from "next/head";

const COLORS = {
  ink: "#1A1A1F",
  plum: "#3D2645",
  amber: "#E8A33D",
  paper: "#FFFFFF",
  mist: "#F1EEF2",
  line: "#E3DEE6",
};

const SAMPLE_PROMPTS = [
  "Quarterly results for my manager — keep it short",
  "Pitch a new vendor tool to procurement",
  "Onboarding overview for new hires",
  "Project retrospective for the team",
];

const ICONS = {
  target: "⊙", growth: "↗", team: "◉", idea: "✦", calendar: "▦",
  money: "$", check: "✓", warning: "!", rocket: "▲", none: null,
};

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.body.appendChild(s);
  });
}

async function generateFullDeck({ topic, context, tone, slideCount }) {
  const resp = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "full", topic, context, tone, slideCount }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || "Generation failed");
  return data.slides;
}

async function regenerateOneSlide({ topic, context, tone, slide, position, total, instruction }) {
  const resp = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "single", topic, context, tone, slide, position, total, instruction }),
  });
  const data = await resp.json();
  if (!resp.ok) throw new Error(data.error || "Regeneration failed");
  return data.slide;
}

function IconBadge({ icon, size = 22 }) {
  const glyph = ICONS[icon];
  if (!glyph) return null;
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: COLORS.plum, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <span style={{ color: COLORS.amber, fontSize: size * 0.5, fontWeight: 700, lineHeight: 1 }}>{glyph}</span>
    </div>
  );
}

function SlidePreview({ slide, index, onRegenerate, regenerating }) {
  const isTitle = slide.layout === "title";
  const [showAsk, setShowAsk] = useState(false);
  const [instruction, setInstruction] = useState("");

  const submit = (withInstruction) => {
    onRegenerate(index, withInstruction);
    setShowAsk(false);
    setInstruction("");
  };

  return (
    <div style={{
      background: isTitle ? COLORS.plum : COLORS.paper,
      border: isTitle ? "none" : `1px solid ${COLORS.line}`,
      borderRadius: 10, aspectRatio: "16/9", width: "100%",
      padding: isTitle ? "10% 8%" : "7% 7%", display: "flex", flexDirection: "column",
      justifyContent: isTitle ? "center" : "flex-start", position: "relative", overflow: "hidden",
    }}>
      <div style={{ position: "absolute", top: 10, right: 14, fontSize: 10, color: isTitle ? "rgba(255,255,255,0.45)" : "#B8B2C0" }}>
        {index + 1}
      </div>

      {regenerating && (
        <div style={{ position: "absolute", inset: 0, background: "rgba(255,255,255,0.85)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 5 }}>
          <div style={{ width: 22, height: 22, borderRadius: "50%", border: `3px solid ${COLORS.line}`, borderTopColor: COLORS.plum, animation: "spin 0.8s linear infinite" }} />
        </div>
      )}

      {!regenerating && !showAsk && (
        <div style={{ position: "absolute", bottom: 8, right: 8, display: "flex", gap: 4, zIndex: 4 }}>
          <button title="Regenerate" onClick={() => submit("")} style={{ width: 24, height: 24, borderRadius: 6, border: "none", cursor: "pointer", background: isTitle ? "rgba(255,255,255,0.18)" : COLORS.mist, color: isTitle ? "#fff" : COLORS.plum, fontSize: 12 }}>↻</button>
          <button title="Tell it what to change" onClick={() => setShowAsk(true)} style={{ width: 24, height: 24, borderRadius: 6, border: "none", cursor: "pointer", background: isTitle ? "rgba(255,255,255,0.18)" : COLORS.mist, color: isTitle ? "#fff" : COLORS.plum, fontSize: 11 }}>✎</button>
        </div>
      )}

      {showAsk && !regenerating && (
        <div style={{ position: "absolute", inset: 0, background: "rgba(255,255,255,0.97)", display: "flex", flexDirection: "column", justifyContent: "center", padding: "8%", gap: 8, zIndex: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 600 }}>What should change?</div>
          <input autoFocus value={instruction} onChange={(e) => setInstruction(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit(instruction)}
            placeholder="e.g. make it punchier"
            style={{ fontSize: 11, padding: "6px 8px", borderRadius: 6, border: `1px solid ${COLORS.line}`, outline: "none" }} />
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={() => submit(instruction)} style={{ flex: 1, fontSize: 11, padding: "6px 0", borderRadius: 6, border: "none", background: COLORS.plum, color: "#fff", cursor: "pointer" }}>Apply</button>
            <button onClick={() => setShowAsk(false)} style={{ flex: 1, fontSize: 11, padding: "6px 0", borderRadius: 6, border: `1px solid ${COLORS.line}`, background: "#fff", cursor: "pointer" }}>Cancel</button>
          </div>
        </div>
      )}

      {isTitle && (
        <>
          <div style={{ fontFamily: "Cambria, Georgia, serif", fontSize: "clamp(14px,2.6vw,26px)", color: "#fff", fontWeight: 700, lineHeight: 1.15 }}>{slide.title}</div>
          {slide.subtitle && <div style={{ marginTop: 8, color: COLORS.amber, fontSize: "clamp(9px,1.2vw,13px)", fontStyle: "italic" }}>{slide.subtitle}</div>}
        </>
      )}

      {!isTitle && (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: "5%" }}>
            {slide.icon && slide.icon !== "none" && <IconBadge icon={slide.icon} />}
            <div style={{ fontFamily: "Cambria, Georgia, serif", fontSize: "clamp(11px,1.9vw,18px)", color: COLORS.ink, fontWeight: 700 }}>{slide.title}</div>
          </div>

          {slide.layout === "bullets" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "4%" }}>
              {(slide.bullets || []).map((b, i) => (
                <div key={i} style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                  <div style={{ width: 5, height: 5, borderRadius: "50%", background: COLORS.amber, marginTop: 5, flexShrink: 0 }} />
                  <div style={{ fontSize: "clamp(8px,1.3vw,12px)", lineHeight: 1.3 }}>{b}</div>
                </div>
              ))}
            </div>
          )}

          {slide.layout === "twoColumn" && (
            <div style={{ display: "flex", gap: "6%", flex: 1 }}>
              {[slide.columnLeft, slide.columnRight].map((col, ci) => col && (
                <div key={ci} style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: "clamp(8px,1.2vw,11px)", color: COLORS.plum, marginBottom: "6%" }}>{col.header}</div>
                  {(col.items || []).map((it, i) => <div key={i} style={{ fontSize: "clamp(7px,1.1vw,10px)", marginBottom: "5%", lineHeight: 1.3 }}>{it}</div>)}
                </div>
              ))}
            </div>
          )}

          {slide.layout === "bigStat" && (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <div style={{ fontFamily: "Cambria, Georgia, serif", fontSize: "clamp(28px,6vw,52px)", color: COLORS.plum, fontWeight: 700 }}>{slide.stat}</div>
              <div style={{ fontSize: "clamp(8px,1.2vw,11px)", color: "#6B6470", marginTop: 4 }}>{slide.statLabel}</div>
            </div>
          )}

          {slide.layout === "quote" && (
            <div style={{ flex: 1, display: "flex", alignItems: "center" }}>
              <div style={{ fontFamily: "Cambria, Georgia, serif", fontStyle: "italic", fontSize: "clamp(11px,1.8vw,16px)", color: COLORS.plum, lineHeight: 1.4 }}>"{slide.quote}"</div>
            </div>
          )}

          {slide.layout === "comparison" && (
            <div style={{ display: "flex", gap: "4%", flex: 1 }}>
              {[slide.comparisonLeft, slide.comparisonRight].map((col, ci) => col && (
                <div key={ci} style={{ flex: 1, background: COLORS.mist, borderRadius: 8, padding: "6%" }}>
                  <div style={{ fontWeight: 700, fontSize: "clamp(8px,1.2vw,11px)", color: COLORS.plum, marginBottom: "6%" }}>{col.header}</div>
                  {(col.items || []).map((it, i) => <div key={i} style={{ fontSize: "clamp(7px,1.1vw,10px)", marginBottom: "5%", lineHeight: 1.3 }}>{it}</div>)}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

async function exportToPptx(slides, topic) {
  await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pptxgenjs/3.12.0/pptxgen.bundle.js");
  const pptx = new window.PptxGenJS();
  pptx.defineLayout({ name: "WIDE", width: 13.33, height: 7.5 });
  pptx.layout = "WIDE";

  const PLUM = "3D2645", AMBER = "E8A33D", INK = "1A1A1F", MIST = "F1EEF2", MUTED = "6B6470";
  const ICON_GLYPH = { target: "◎", growth: "↗", team: "◉", idea: "✦", calendar: "▦", money: "$", check: "✓", warning: "!", rocket: "▲", none: null };

  slides.forEach((slide, idx) => {
    const s = pptx.addSlide();
    const isTitle = slide.layout === "title";
    s.background = { color: isTitle ? PLUM : "FFFFFF" };
    const hasIcon = !isTitle && slide.icon && ICON_GLYPH[slide.icon];
    const titleX = hasIcon ? 1.3 : 0.6;
    const titleW = hasIcon ? 11.4 : 12.1;

    if (!isTitle) {
      s.addText(String(idx + 1), { x: 12.6, y: 0.25, w: 0.5, h: 0.3, fontSize: 10, color: "B8B2C0", fontFace: "Calibri", align: "right" });
      if (hasIcon) {
        s.addShape("ellipse", { x: 0.55, y: 0.42, w: 0.55, h: 0.55, fill: { color: PLUM }, line: { color: PLUM } });
        s.addText(ICON_GLYPH[slide.icon], { x: 0.55, y: 0.42, w: 0.55, h: 0.55, fontSize: 20, bold: true, color: AMBER, fontFace: "Calibri", align: "center", valign: "middle" });
      }
      s.addText(slide.title || "", { x: titleX, y: 0.4, w: titleW, h: 0.8, fontSize: 28, bold: true, color: PLUM, fontFace: "Cambria", valign: "middle" });
    }

    if (isTitle) {
      s.addText(slide.title || "", { x: 1, y: 2.7, w: 11.3, h: 1.5, fontSize: 40, bold: true, color: "FFFFFF", fontFace: "Cambria", align: "left" });
      if (slide.subtitle) s.addText(slide.subtitle, { x: 1, y: 4.1, w: 11.3, h: 0.6, fontSize: 16, italic: true, color: AMBER, fontFace: "Calibri" });
    } else if (slide.layout === "bullets") {
      const bullets = (slide.bullets || []).map((b) => ({ text: b, options: { bullet: { code: "25CF", color: AMBER }, fontSize: 16, color: INK, fontFace: "Calibri", paraSpaceAfter: 14 } }));
      s.addText(bullets, { x: 0.7, y: 1.6, w: 11.5, h: 5.2 });
    } else if (slide.layout === "twoColumn") {
      [slide.columnLeft, slide.columnRight].forEach((col, ci) => {
        if (!col) return;
        const x = ci === 0 ? 0.6 : 6.85;
        s.addText(col.header || "", { x, y: 1.6, w: 5.8, h: 0.5, fontSize: 16, bold: true, color: PLUM, fontFace: "Calibri" });
        const items = (col.items || []).map((it) => ({ text: it, options: { bullet: { code: "2014", color: AMBER }, fontSize: 14, color: INK, fontFace: "Calibri", paraSpaceAfter: 10 } }));
        s.addText(items, { x, y: 2.2, w: 5.8, h: 4.6 });
      });
    } else if (slide.layout === "bigStat") {
      s.addText(slide.stat || "", { x: 0.6, y: 2.5, w: 12.1, h: 2, fontSize: 80, bold: true, color: PLUM, fontFace: "Cambria", align: "center" });
      s.addText(slide.statLabel || "", { x: 0.6, y: 4.6, w: 12.1, h: 0.6, fontSize: 16, color: MUTED, fontFace: "Calibri", align: "center" });
    } else if (slide.layout === "quote") {
      s.addText(`"${slide.quote || ""}"`, { x: 1.2, y: 2.6, w: 10.9, h: 2.2, fontSize: 26, italic: true, color: PLUM, fontFace: "Cambria", align: "left", valign: "middle" });
    } else if (slide.layout === "comparison") {
      [slide.comparisonLeft, slide.comparisonRight].forEach((col, ci) => {
        if (!col) return;
        const x = ci === 0 ? 0.6 : 6.85;
        s.addShape("roundRect", { x, y: 1.6, w: 5.8, h: 5.2, fill: { color: MIST }, line: { color: MIST }, rectRadius: 0.08 });
        s.addText(col.header || "", { x: x + 0.3, y: 1.85, w: 5.2, h: 0.5, fontSize: 16, bold: true, color: PLUM, fontFace: "Calibri" });
        const items = (col.items || []).map((it) => ({ text: it, options: { bullet: { code: "2022", color: AMBER }, fontSize: 13, color: INK, fontFace: "Calibri", paraSpaceAfter: 10 } }));
        s.addText(items, { x: x + 0.3, y: 2.4, w: 5.2, h: 4.2 });
      });
    }

    if (slide.notes) s.addNotes(slide.notes);
  });

  const fileName = `${(topic || "presentation").slice(0, 40).replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.pptx`;
  await pptx.writeFile({ fileName });
}

export default function Home() {
  const [stage, setStage] = useState("input");
  const [topic, setTopic] = useState("");
  const [context, setContext] = useState("");
  const [tone, setTone] = useState("Clear and professional");
  const [slideCount, setSlideCount] = useState(6);
  const [slides, setSlides] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [exporting, setExporting] = useState(false);
  const [regeneratingIdx, setRegeneratingIdx] = useState(null);

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setStage("loading");
    setErrorMsg("");
    try {
      const result = await generateFullDeck({ topic, context, tone, slideCount });
      if (!Array.isArray(result) || result.length === 0) throw new Error("empty");
      setSlides(result);
      setStage("review");
    } catch (e) {
      setErrorMsg(e.message || "Something went wrong putting that together. Mind trying again?");
      setStage("error");
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportToPptx(slides, topic);
    } catch (e) {
      setErrorMsg("Couldn't build the download just now. Try again in a moment.");
    } finally {
      setExporting(false);
    }
  };

  const handleRegenerateSlide = async (idx, instruction) => {
    setRegeneratingIdx(idx);
    try {
      const updated = await regenerateOneSlide({
        topic, context, tone, slide: slides[idx], position: idx, total: slides.length, instruction,
      });
      setSlides((prev) => prev.map((s, i) => (i === idx ? updated : s)));
    } catch (e) {
      // leave slide as-is on failure
    } finally {
      setRegeneratingIdx(null);
    }
  };

  const updateSlideTitle = (idx, val) => {
    setSlides((prev) => prev.map((s, i) => (i === idx ? { ...s, title: val } : s)));
  };

  return (
    <>
      <Head>
        <title>Deckhand — presentations, without the dread</title>
      </Head>
      <div style={{ minHeight: "100vh", background: COLORS.mist, fontFamily: "system-ui, -apple-system, sans-serif", color: COLORS.ink }}>
        <div style={{ maxWidth: 880, margin: "0 auto", padding: "48px 24px 80px" }}>
          <div style={{ marginBottom: 40 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              <span style={{ fontFamily: "Cambria, Georgia, serif", fontSize: 28, fontWeight: 700, color: COLORS.plum }}>Deckhand</span>
              <span style={{ fontSize: 13, color: "#8A8390" }}>presentations, without the dread</span>
            </div>
          </div>

          {stage === "input" && (
            <div style={{ background: COLORS.paper, borderRadius: 16, padding: 32, border: `1px solid ${COLORS.line}` }}>
              <label style={{ display: "block", fontSize: 15, fontWeight: 600, marginBottom: 8 }}>What's this presentation for?</label>
              <textarea value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Updating leadership on the Q3 marketing results" rows={2}
                style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: `1px solid ${COLORS.line}`, fontSize: 15, fontFamily: "inherit", resize: "vertical", boxSizing: "border-box", outline: "none" }} />

              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
                {SAMPLE_PROMPTS.map((p) => (
                  <button key={p} onClick={() => setTopic(p)} style={{ fontSize: 12, padding: "6px 10px", borderRadius: 20, border: `1px solid ${COLORS.line}`, background: COLORS.mist, color: "#5C5564", cursor: "pointer" }}>{p}</button>
                ))}
              </div>

              <label style={{ display: "block", fontSize: 15, fontWeight: 600, marginTop: 24, marginBottom: 8 }}>
                Anything specific to include? <span style={{ fontWeight: 400, color: "#8A8390" }}>(optional)</span>
              </label>
              <textarea value={context} onChange={(e) => setContext(e.target.value)} placeholder="Numbers, names, dates, key points — paste anything rough here" rows={3}
                style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: `1px solid ${COLORS.line}`, fontSize: 14, fontFamily: "inherit", resize: "vertical", boxSizing: "border-box", outline: "none" }} />

              <div style={{ display: "flex", gap: 20, marginTop: 24, flexWrap: "wrap" }}>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Tone</label>
                  <select value={tone} onChange={(e) => setTone(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: `1px solid ${COLORS.line}`, fontSize: 13, background: COLORS.paper }}>
                    <option>Clear and professional</option>
                    <option>Confident and persuasive</option>
                    <option>Friendly and casual</option>
                    <option>Formal and executive</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Slides</label>
                  <select value={slideCount} onChange={(e) => setSlideCount(Number(e.target.value))} style={{ padding: "8px 10px", borderRadius: 8, border: `1px solid ${COLORS.line}`, fontSize: 13, background: COLORS.paper }}>
                    {[4, 5, 6, 8, 10, 12].map((n) => <option key={n} value={n}>{n} slides</option>)}
                  </select>
                </div>
              </div>

              <button onClick={handleGenerate} disabled={!topic.trim()}
                style={{ marginTop: 28, padding: "13px 28px", borderRadius: 10, border: "none", background: topic.trim() ? COLORS.plum : "#CFC9D4", color: "#fff", fontSize: 15, fontWeight: 600, cursor: topic.trim() ? "pointer" : "not-allowed", width: "100%" }}>
                Build my slides
              </button>
            </div>
          )}

          {stage === "loading" && (
            <div style={{ background: COLORS.paper, borderRadius: 16, padding: 60, border: `1px solid ${COLORS.line}`, textAlign: "center" }}>
              <div style={{ width: 36, height: 36, margin: "0 auto 18px", borderRadius: "50%", border: `3px solid ${COLORS.line}`, borderTopColor: COLORS.plum, animation: "spin 0.8s linear infinite" }} />
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
              <div style={{ fontSize: 15, color: "#5C5564" }}>Putting your slides together…</div>
            </div>
          )}

          {stage === "error" && (
            <div style={{ background: COLORS.paper, borderRadius: 16, padding: 32, border: `1px solid ${COLORS.line}` }}>
              <div style={{ fontSize: 15, marginBottom: 16 }}>{errorMsg}</div>
              <button onClick={() => setStage("input")} style={{ padding: "10px 20px", borderRadius: 8, border: `1px solid ${COLORS.line}`, background: COLORS.mist, cursor: "pointer", fontSize: 14 }}>Back</button>
            </div>
          )}

          {stage === "review" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                <div style={{ fontSize: 14, color: "#5C5564" }}>{slides.length} slides — click any title to edit it</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => setStage("input")} style={{ padding: "9px 16px", borderRadius: 8, border: `1px solid ${COLORS.line}`, background: COLORS.paper, cursor: "pointer", fontSize: 13 }}>Start over</button>
                  <button onClick={handleExport} disabled={exporting} style={{ padding: "9px 18px", borderRadius: 8, border: "none", background: COLORS.amber, color: "#3A2300", fontWeight: 700, cursor: exporting ? "default" : "pointer", fontSize: 13 }}>
                    {exporting ? "Building file…" : "Download .pptx"}
                  </button>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16 }}>
                {slides.map((slide, idx) => (
                  <div key={idx}>
                    <SlidePreview slide={slide} index={idx} onRegenerate={handleRegenerateSlide} regenerating={regeneratingIdx === idx} />
                    <input value={slide.title || ""} onChange={(e) => updateSlideTitle(idx, e.target.value)}
                      style={{ marginTop: 6, width: "100%", border: "none", background: "transparent", fontSize: 12, color: "#8A8390", padding: "2px 4px", outline: "none", boxSizing: "border-box" }} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
