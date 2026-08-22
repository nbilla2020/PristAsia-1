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
  const prompt = body.prompt?.trim();
  const quality = body.quality && qualities.has(body.quality) ? body.quality : "medium";
  if (!prompt || prompt.length > 240) return NextResponse.json({ error: "Enter a design prompt of up to 240 characters." }, { status: 400 });

  const isHex = (value?: string): value is string => Boolean(value && /^#[0-9a-f]{6}$/i.test(value));
  const palette = isHex(body.palette?.background) && isHex(body.palette?.accent)
    ? `Use ${body.palette.background} as the dominant background and ${body.palette.accent} as the main accent colour.`
    : "";
  const artPrompt = `Create premium abstract background artwork for a landscape business card. ${prompt}. ${palette} No words, letters, numbers, logos, signatures, watermarks, mockup, card edges, hands, or objects. Keep the left third calm and dark for readable white typography. Sophisticated brand identity, precise, minimal, print-ready, full bleed.`;

  try {
    const reference = body.referenceImage?.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
    let response: Response;
    if (reference && body.referenceImage!.length < 5_000_000) {
      const form = new FormData();
      form.append("model", "gpt-image-2"); form.append("prompt", `${artPrompt} Use the attached card only as visual inspiration; create original artwork.`);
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
