"use client";

import { ChangeEvent, KeyboardEvent, useMemo, useRef, useState } from "react";

type Details = { company: string; name: string; role: string; email: string; phone: string; website: string };
type Theme = { id: string; label: string; dark: string; deep: string; accent: string; accent2: string; glow: string; tagline?: string; services?: string[] };
type Quality = "low" | "medium" | "high";

const qualityOptions: Array<{ id: Quality; label: string; cost: string; hint: string }> = [
  { id: "low", label: "Low", cost: "₹0.48", hint: "Fast draft" },
  { id: "medium", label: "Medium", cost: "₹3.92", hint: "Balanced" },
  { id: "high", label: "High", cost: "₹15.79", hint: "Final artwork" },
];

const themes: Theme[] = [
  { id: "teal", label: "Deep Current", dark: "#061827", deep: "#09263a", accent: "#22d3c5", accent2: "#5ee7ff", glow: "rgba(34,211,197,.30)" },
  { id: "gold", label: "Black & Gold", dark: "#100f0e", deep: "#27221b", accent: "#d5ae62", accent2: "#fff0bd", glow: "rgba(213,174,98,.24)" },
  { id: "violet", label: "Electric Violet", dark: "#130d27", deep: "#2a1553", accent: "#a78bfa", accent2: "#f0abfc", glow: "rgba(167,139,250,.30)" },
];

const initialDetails: Details = { company: "Your Company", name: "Narasimha Reddy", role: "Founder & AI Solutions Architect", email: "hello@example.com", phone: "+91 98765 43210", website: "example.com" };

function Icon({ name, size = 18 }: { name: "spark" | "upload" | "download" | "wand" | "check"; size?: number }) {
  const paths = {
    spark: <path d="M12 2l1.5 5.3L19 9l-5.5 1.7L12 16l-1.5-5.3L5 9l5.5-1.7L12 2Zm-7 12 .8 2.2L8 17l-2.2.8L5 20l-.8-2.2L2 17l2.2-.8L5 14Z" />,
    upload: <><path d="M12 16V4m0 0L7 9m5-5 5 5"/><path d="M5 15v4h14v-4"/></>,
    download: <><path d="M12 4v12m0 0 5-5m-5 5-5-5"/><path d="M5 20h14"/></>,
    wand: <><path d="m15 4 5 5L8 21l-5-5L15 4Z"/><path d="m6 14 5 5M4 3v4M2 5h4M19 15v4m-2-2h4"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={name === "spark" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function companyInitials(company: string) {
  const words = company.trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? `${words[0][0]}${words[words.length - 1][0]}` : words[0]?.slice(0, 2) || "CO").toUpperCase();
}

function LogoMark({ logo, company, compact = false }: { logo: string | null; company: string; compact?: boolean }) {
  if (logo) return <img className={compact ? "uploaded-logo compact" : "uploaded-logo"} src={logo} alt="Uploaded company logo" />;
  const initials = companyInitials(company);
  return <div className={compact ? "logo-mark compact" : "logo-mark"}><i>{initials[0]}</i><span>{initials[1] || ""}</span></div>;
}

function BusinessCard({ side, details, logo, theme, generatedImage }: { side: "front" | "back"; details: Details; logo: string | null; theme: Theme; generatedImage: string | null }) {
  const style = { "--card-dark": theme.dark, "--card-deep": theme.deep, "--card-accent": theme.accent, "--card-accent-2": theme.accent2, "--card-glow": theme.glow } as React.CSSProperties;
  return <article className={`business-card ${side}`} style={style} aria-label={`${side} of business card`}>
    {generatedImage && <img className="generated-art" src={generatedImage} alt="Generated card artwork"/>}<div className="card-shade"/><div className="card-grid"/>{!generatedImage && <><div className="ribbon ribbon-a"/><div className="ribbon ribbon-b"/><div className="ribbon ribbon-c"/></>}
    {side === "front" ? <>
      <div className="brand-lockup"><LogoMark logo={logo} company={details.company}/><div className="brand-divider"/><strong>{details.company}</strong></div>
      <div className="identity"><p>{details.name}</p><span>{details.role}</span></div>
      <div className="micro-label">{theme.tagline || "INTELLIGENCE, BEAUTIFULLY ENGINEERED"}</div>
    </> : <>
      <div className="back-brand"><LogoMark logo={logo} company={details.company} compact/><span>{details.company}</span></div>
      <div className="contact-list"><div><small>E</small><span>{details.email}</span></div><div><small>P</small><span>{details.phone}</span></div><div><small>W</small><span>{details.website}</span></div></div>
      <div className="service-line">{(theme.services || ["AI", "CLOUD", "SOFTWARE"]).map((service, index) => <span key={`${service}-${index}`}>{index > 0 && <i/>}{service}</span>)}</div>
    </>}
  </article>;
}

function escapeXml(value: string) { return value.replace(/[<>&'\"]/g, (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[char] || char)); }
function extractImagePalette(source: string): Promise<{ dark: string; accent: string }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas"); canvas.width = 48; canvas.height = 32;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return reject(new Error("Canvas is unavailable."));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let darkest = [20, 24, 30], darkestScore = Infinity, accent = [34, 211, 197], accentScore = -1;
      for (let index = 0; index < pixels.length; index += 16) {
        const r = pixels[index], g = pixels[index + 1], b = pixels[index + 2];
        const max = Math.max(r, g, b), min = Math.min(r, g, b), light = (max + min) / 2;
        const saturation = max === min ? 0 : (max - min) / (255 - Math.abs(2 * light - 255));
        if (light < darkestScore) { darkestScore = light; darkest = [r, g, b]; }
        const score = saturation * (1 - Math.abs(light - 145) / 180);
        if (light > 55 && score > accentScore) { accentScore = score; accent = [r, g, b]; }
      }
      const hex = (rgb: number[]) => `#${rgb.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
      resolve({ dark: hex(darkest), accent: hex(accent) });
    };
    image.onerror = () => reject(new Error("Could not read generated artwork colors.")); image.src = source;
  });
}
function makeSvg(side: "front" | "back", details: Details, theme: Theme, generatedImage: string | null, logo: string | null) {
  const content = side === "front"
    ? `<text x="78" y="410" fill="#fff" font-family="Arial" font-size="48" font-weight="700">${escapeXml(details.name.toUpperCase())}</text><text x="78" y="454" fill="${theme.accent}" font-family="Arial" font-size="23">${escapeXml(details.role)}</text>`
    : `<text x="115" y="254" fill="#fff" font-family="Arial" font-size="27">${escapeXml(details.email)}</text><text x="115" y="313" fill="#fff" font-family="Arial" font-size="27">${escapeXml(details.phone)}</text><text x="115" y="372" fill="#fff" font-family="Arial" font-size="27">${escapeXml(details.website)}</text>`;
  const background = generatedImage ? `<image href="${generatedImage}" width="1125" height="675" preserveAspectRatio="xMidYMid slice"/><rect width="1125" height="675" fill="#031018" fill-opacity=".32"/>` : `<rect width="1125" height="675" fill="url(#bg)"/><rect width="1125" height="675" fill="url(#grid)"/><path d="M360 720C470 480 710 550 1130 90" fill="none" stroke="${theme.accent}" stroke-opacity=".18" stroke-width="150"/><path d="M330 710C480 450 720 540 1140 80" fill="none" stroke="url(#line)" stroke-width="12"/><path d="M420 720C540 500 760 580 1140 190" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4"/>`;
  const logoMarkup = logo
    ? `<image href="${escapeXml(logo)}" x="78" y="62" width="72" height="72" preserveAspectRatio="xMidYMid meet"/>`
    : `<text x="78" y="126" fill="${theme.accent}" font-family="Arial" font-size="54" font-weight="900">${escapeXml(companyInitials(details.company))}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1125" height="675" viewBox="0 0 1125 675"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="${theme.dark}"/><stop offset="1" stop-color="${theme.deep}"/></linearGradient><linearGradient id="line"><stop stop-color="${theme.accent}"/><stop offset="1" stop-color="${theme.accent2}"/></linearGradient><pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="${theme.accent}" stroke-opacity=".08"/></pattern></defs>${background}${logoMarkup}<line x1="168" y1="68" x2="168" y2="132" stroke="${theme.accent}" stroke-opacity=".7"/><text x="190" y="119" fill="#fff" font-family="Arial" font-size="43" font-weight="700">${escapeXml(details.company)}</text>${content}<text x="78" y="616" fill="#fff" fill-opacity=".55" font-family="Arial" font-size="14" letter-spacing="4">AI • CLOUD • SOFTWARE</text></svg>`;
}
function downloadBlob(content: Blob, filename: string) { const url = URL.createObjectURL(content); const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }

export default function Home() {
  const [details, setDetails] = useState(initialDetails);
  const [prompt, setPrompt] = useState("Modern premium AI company card, deep navy with flowing teal light, refined and minimal");
  const [themeId, setThemeId] = useState("teal"); const [aiTheme, setAiTheme] = useState<Theme | null>(null); const [conceptName, setConceptName] = useState("Midnight Current"); const [logo, setLogo] = useState<string | null>(null);
  const [quality, setQuality] = useState<Quality>("medium"); const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [activeSide, setActiveSide] = useState<"front" | "back">("front"); const [generating, setGenerating] = useState(false); const [generated, setGenerated] = useState(true);
  const [customTheme, setCustomTheme] = useState<Theme>({ ...themes[0], id: "custom", label: "Custom" });
  const [lastCost, setLastCost] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  const theme = useMemo(() => themeId === "custom" ? customTheme : themeId === "ai" && aiTheme ? aiTheme : themes.find((item) => item.id === themeId) || themes[0], [themeId, aiTheme, customTheme]);
  const readFile = (event: ChangeEvent<HTMLInputElement>, setValue: (value: string) => void) => { const file = event.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => setValue(String(reader.result)); reader.readAsDataURL(file); };
  const generate = async () => {
    if (!prompt.trim() || generating) return;
    setGenerating(true); setGenerated(false); setError(null);
    try {
      const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt, quality, palette: { background: theme.dark, accent: theme.accent } }) });
      const payload = await response.json() as { image?: string; error?: string; estimatedOutputCostInr?: number };
      if (!response.ok || !payload.image) throw new Error(payload.error || "Could not generate the card.");
      setGeneratedImage(payload.image); setLastCost(payload.estimatedOutputCostInr ?? null);
      try {
        const colors = await extractImagePalette(payload.image);
        setCustomTheme({ ...theme, id: "custom", label: "AI Palette", dark: colors.dark, deep: colors.dark, accent: colors.accent, accent2: colors.accent, glow: `${colors.accent}55` });
        setThemeId("custom");
      } catch { /* Keep the selected palette if color extraction is unavailable. */ }
      setConceptName("Generated Concept"); setGenerated(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not generate the card."); }
    finally { setGenerating(false); }
  };
  const handlePromptKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => { if ((event.metaKey || event.ctrlKey) && event.key === "Enter") { event.preventDefault(); void generate(); } };
  const exportCard = (format: "svg" | "png") => { const svg = makeSvg(activeSide, details, theme, generatedImage, logo); if (format === "svg") return downloadBlob(new Blob([svg], { type: "image/svg+xml" }), `cardforge-${activeSide}.svg`); const image = new Image(); image.onload = () => { const canvas = document.createElement("canvas"); canvas.width = 1125; canvas.height = 675; canvas.getContext("2d")?.drawImage(image, 0, 0); canvas.toBlob((blob) => blob && downloadBlob(blob, `cardforge-${activeSide}.png`), "image/png"); }; image.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })); };
  return <main className="app-shell">
    <header className="topbar"><div className="app-brand"><div className="app-logo"><Icon name="spark" size={17}/></div><div><strong>CardForge</strong><span>AI STUDIO</span></div></div><div className="stepper"><span className="done"><i><Icon name="check" size={13}/></i>Brief</span><b/><span className="active"><i>2</i>Design</span><b/><span><i>3</i>Export</span></div><button className="ghost-button" onClick={() => { setDetails(initialDetails); setPrompt("Modern premium AI company card, deep navy with flowing teal light, refined and minimal"); setThemeId("teal"); setAiTheme(null); setConceptName("Midnight Current"); setQuality("medium"); setGeneratedImage(null); setLastCost(null); setError(null); setLogo(null); }}>Reset studio</button></header>
    <div className={`workspace ${generatedImage ? "" : "brief-only"}`}>
      <aside className="control-panel">
        <div className="panel-intro"><span>DESIGN BRIEF</span><h1>Turn your idea into a card.</h1><p>Describe the look, add your references, then refine every detail.</p></div>
        <label className="field-label" htmlFor="designPrompt">Your design prompt</label><div className="prompt-box"><textarea id="designPrompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={handlePromptKeyDown} rows={4} maxLength={240}/><span>{prompt.length}/240</span></div>
        <div className="upload-row single"><button className={`upload-card ${logo ? "has-file" : ""}`} onClick={() => logoRef.current?.click()}><div>{logo ? <img src={logo} alt="Logo preview"/> : <Icon name="upload"/>}</div><strong>{logo ? "Logo added" : "Your logo"}</strong><span>{logo ? "Click to replace" : "SVG or PNG"}</span></button><input ref={logoRef} type="file" accept="image/*" hidden onChange={(e) => readFile(e, setLogo)}/></div>
        <div className="separator"><span>DETAILS</span></div><div className="form-grid"><label className="wide"><span>Company name</span><input value={details.company} onChange={(e) => setDetails({...details, company: e.target.value})}/></label><label className="wide"><span>Full name</span><input value={details.name} onChange={(e) => setDetails({...details, name: e.target.value})}/></label><label className="wide"><span>Role / title</span><input value={details.role} onChange={(e) => setDetails({...details, role: e.target.value})}/></label><label><span>Email</span><input value={details.email} onChange={(e) => setDetails({...details, email: e.target.value})}/></label><label><span>Phone</span><input value={details.phone} onChange={(e) => setDetails({...details, phone: e.target.value})}/></label><label className="wide"><span>Website</span><input value={details.website} onChange={(e) => setDetails({...details, website: e.target.value})}/></label></div>
        <div className="quality-picker"><div><span>OPENAI MODEL</span><small>Choose image quality</small></div><div className="quality-options">{qualityOptions.map((option) => <button key={option.id} className={quality === option.id ? "active" : ""} onClick={() => setQuality(option.id)} title={option.hint}><b>{option.label}</b><span>{option.cost}</span></button>)}</div></div>
        <p className="cost-note cost-note-before"><i/> {lastCost === null ? `Estimated cost: ${qualityOptions.find((option) => option.id === quality)?.cost} + input tokens` : `Last generation: ₹${lastCost.toFixed(2)} + input tokens`}</p><button className="generate-button" onClick={() => void generate()} disabled={generating || !prompt.trim()}><Icon name="wand"/><span>{generating ? "Generating your design…" : "Generate front & back"}</span><kbd>⌘↵</kbd></button>{error && <p className="api-error" role="alert">{error}</p>}
      </aside>
      {generatedImage && <section className="stage"><div className="stage-head"><div><span>LIVE CONCEPT</span><h2>{conceptName}</h2></div><div className="stage-actions"><span className={`status ${generated ? "" : "working"}`}><i/>{generated ? "Ready to customize" : "Creating concept"}</span><button onClick={() => exportCard("svg")}><Icon name="download"/> SVG</button><button className="primary-small" onClick={() => exportCard("png")}><Icon name="download"/> PNG</button></div></div>
        <div className={`canvas-area ${generating ? "generating" : ""}`}><div className="ambient ambient-one"/><div className="ambient ambient-two"/><div className="card-stack"><BusinessCard side={activeSide} details={details} logo={logo} theme={theme} generatedImage={generatedImage}/><div className="under-card"/></div>{generating && <div className="generating-overlay"><Icon name="spark" size={22}/><strong>Creating your design…</strong><span>{quality[0].toUpperCase() + quality.slice(1)} quality · this can take up to two minutes</span></div>}<div className="side-toggle"><button className={activeSide === "front" ? "active" : ""} onClick={() => setActiveSide("front")}><span>01</span> Front</button><button className={activeSide === "back" ? "active" : ""} onClick={() => setActiveSide("back")}><span>02</span> Back</button></div></div>
        <div className="concept-footer"><div className="themes"><span>COLOUR STORY</span>{(themeId === "custom" ? [customTheme, ...themes] : aiTheme ? [aiTheme, ...themes] : themes).map((item) => <button key={item.id} className={item.id === themeId ? "active" : ""} onClick={() => setThemeId(item.id)} title={item.label}><i style={{background: item.accent}}/><b>{item.label}</b></button>)}</div><div className="quality"><span>PRINT SPEC</span><strong>3.5 × 2 in</strong><i/><strong>300 DPI + bleed</strong></div></div>
      </section>}
    </div>
  </main>;
}
