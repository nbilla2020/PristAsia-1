import { NextResponse } from "next/server";

export const runtime = "nodejs";

type Quality = "low" | "medium" | "high";
type RequestBody = { prompt?: string; quality?: Quality; referenceImage?: string | null; palette?: { background?: string; accent?: string } };
const qualities = new Set<Quality>(["low", "medium", "high"]);
const outputCostsInr: Record<Quality, number> = { low: 0.48, medium: 3.92, high: 15.79 };

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "OpenAI is not configured. Add OPENAI_API_KEY to .env.local and restart the app." }, { status: 503 });

  let body: RequestBody;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const prompt = body.prompt?.trim().replace(/\s+/g, " ");
  const quality = body.quality && qualities.has(body.quality) ? body.quality : "medium";
  if (!prompt || prompt.length > 240) return NextResponse.json({ error: "Enter a design prompt of up to 240 characters." }, { status: 400 });

  const isHex = (value?: string): value is string => Boolean(value && /^#[0-9a-f]{6}$/i.test(value));
  const palette = isHex(body.palette?.background) && isHex(body.palette?.accent)
    ? `Dominant background colour ${body.palette.background}, main accent colour ${body.palette.accent}; keep the palette cohesive and derived from these two tones.`
    : "";
  const artPrompt = [
    "Create premium abstract full-bleed background artwork for a landscape business card, designed by a senior brand identity studio.",
    prompt.endsWith(".") ? prompt : `${prompt}.`,
    palette,
    "Composition: rule-of-thirds, with visual interest, texture, and light concentrated in the right two-thirds of the frame.",
    "Keep the entire left third of the frame calm, dark, and low-contrast with smooth uninterrupted gradients, so white typography placed there stays crisp and legible.",
    "Style: sophisticated, minimal, refined, elegant lighting, subtle depth, soft gradients, precise linework, cohesive brand identity.",
    "Finish: print-ready, 300 DPI quality, smooth gradients with no banding or noise, natural colour balance, no oversaturation.",
    "Strictly exclude: any text, words, letters, numbers, typography, logos, monograms, signatures, watermarks, borders, frames, vignettes, UI elements, mockup props, card edges, hands, people, or unrelated objects. Background artwork only, edge-to-edge, no negative space padding.",
  ].filter(Boolean).join(" ");

  try {
    const reference = body.referenceImage?.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
    let response: Response;
    if (reference && body.referenceImage!.length < 5_000_000) {
      const form = new FormData();
      form.append("model", "gpt-image-2"); form.append("prompt", `${artPrompt} Use the attached reference only as loose visual inspiration for mood, palette, and texture — do not reproduce its layout, text, or logo; create wholly original artwork.`);
      form.append("size", "1536x1024"); form.append("quality", quality); form.append("output_format", "png");
      form.append("image", new Blob([Buffer.from(reference[2], "base64")], { type: reference[1] }), "reference.png");
      response = await fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { Authorization: `Bearer ${apiKey}` }, body: form });
    } else {
      response = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "gpt-image-2", prompt: artPrompt, size: "1536x1024", quality, output_format: "png", n: 1 }),
      });
    }
    const payload = await response.json() as { data?: Array<{ b64_json?: string }>; error?: { message?: string } };
    if (!response.ok) return NextResponse.json({ error: payload.error?.message || "The design could not be generated." }, { status: response.status });
    const image = payload.data?.[0]?.b64_json;
    if (!image) throw new Error("The generator returned no image.");
    return NextResponse.json({ image: `data:image/png;base64,${image}`, quality, estimatedOutputCostInr: outputCostsInr[quality] });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Generation failed." }, { status: 500 });
  }
}
