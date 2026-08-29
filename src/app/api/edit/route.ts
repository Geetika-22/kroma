import { NextRequest } from "next/server";
import { GoogleGenAI, Modality } from "@google/genai";
import { db } from "@/db";
import { edits } from "@/db/schema";
import { buildKromaPrompt } from "@/lib/kroma-prompt";
import { applyDemoFilter } from "@/lib/demo-filters";

export const runtime = "nodejs";
export const maxDuration = 60;

const GEMINI_MODEL_CANDIDATES = [
  "gemini-2.5-flash-image",
  "gemini-2.5-flash-image-preview",
];

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

type EditResult = {
  editedBase64: string;
  editedMime: string;
  modelNotes: string;
  provider: string;
};

type ExtraRef = { mime: string; b64: string };

async function formFileToRef(entry: FormDataEntryValue | null): Promise<ExtraRef | null> {
  if (!(entry instanceof File) || entry.size === 0) return null;
  if (entry.size > MAX_UPLOAD_BYTES) return null;
  const buf = Buffer.from(await entry.arrayBuffer());
  return { mime: entry.type || "image/jpeg", b64: buf.toString("base64") };
}

function readUserKey(req: NextRequest, header: string): string | undefined {
  const v = req.headers.get(header)?.trim();
  if (!v || v.length < 8 || v.length > 512) return undefined;
  return v;
}

export async function POST(req: NextRequest) {
  // Public site never uses server billing unless you explicitly opt in.
  // Visitors must paste their own key in the UI (browser only).
  const allowServerKeys = process.env.KROMA_USE_SERVER_KEYS === "true";
  const geminiKey =
    readUserKey(req, "x-kroma-gemini-key") ||
    (allowServerKeys ? process.env.GEMINI_API_KEY : undefined);
  const openRouterKey =
    readUserKey(req, "x-kroma-openrouter-key") ||
    (allowServerKeys ? process.env.OPENROUTER_API_KEY : undefined);
  const grokKey =
    readUserKey(req, "x-kroma-grok-key") ||
    (allowServerKeys ? process.env.XAI_API_KEY : undefined);
  const openAiKey = allowServerKeys ? process.env.OPENAI_API_KEY : undefined;
  const hfKey = allowServerKeys ? process.env.HUGGINGFACE_API_KEY : undefined;

  if (!geminiKey && !openRouterKey && !openAiKey && !hfKey && !grokKey) {
    return Response.json(
      {
        error:
          "No AI provider configured. Add GEMINI_API_KEY, OPENAI_API_KEY, OPENROUTER_API_KEY, or HUGGINGFACE_API_KEY to your .env file.",
        code: "NO_API_KEY",
      },
      { status: 500 }
    );
  }

  // ------------------------------------------------------------
  // Accept either multipart/form-data (preferred) or JSON+base64.
  // Multipart avoids Next.js body-size limits and is ~33% smaller.
  // ------------------------------------------------------------
  let instruction = "";
  let preset: string | null = null;
  let mimeType = "";
  let cleanBase64 = "";
  let styleRef: { mime: string; b64: string } | null = null;
  let outfitRef: { mime: string; b64: string } | null = null;

  try {
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const file = form.get("image");
      instruction = String(form.get("instruction") || "").trim();
      preset = (form.get("preset") as string) || null;
      if (preset === "null" || preset === "") preset = null;

      if (!(file instanceof File)) {
        return Response.json(
          { error: "Missing 'image' file in form data." },
          { status: 400 }
        );
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return Response.json(
          { error: `Image too large. Max ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.` },
          { status: 413 }
        );
      }
      const buf = Buffer.from(await file.arrayBuffer());
      cleanBase64 = buf.toString("base64");
      mimeType = file.type || "image/jpeg";

      styleRef = await formFileToRef(form.get("styleRef"));
      outfitRef = await formFileToRef(form.get("outfitRef"));
    } else {
      // JSON fallback
      const body = (await req.json()) as {
        imageBase64?: string;
        mimeType?: string;
        instruction?: string;
        preset?: string | null;
      };
      instruction = (body.instruction || "").trim();
      preset = body.preset ?? null;
      mimeType = body.mimeType || "";
      const raw = body.imageBase64 || "";
      cleanBase64 = raw.includes(",") ? raw.split(",")[1] : raw;
    }
  } catch (err) {
    console.error("[kroma] failed to parse request body:", err);
    return Response.json(
      { error: "Could not read the uploaded image. Try a smaller file." },
      { status: 400 }
    );
  }

  if (!cleanBase64 || !mimeType || !instruction) {
    return Response.json(
      { error: "image, mimeType and instruction are all required." },
      { status: 400 }
    );
  }

  const fullPrompt = buildKromaPrompt({
    instruction,
    preset,
    hasStyleRef: !!styleRef,
    hasOutfitRef: !!outfitRef,
  });
  const started = Date.now();

  const errors: { provider: string; message: string; code?: string }[] = [];
  let result: EditResult | null = null;

  // ---- Provider 1: Gemini direct ----
  if (geminiKey && !result) {
    try {
      result = await editWithGemini({
        apiKey: geminiKey,
        mimeType,
        cleanBase64,
        fullPrompt,
        extraRefs: [styleRef, outfitRef].filter(Boolean) as { mime: string; b64: string }[],
      });
    } catch (err) {
      const parsed = parseError(err);
      errors.push({ provider: "gemini", ...parsed });
      // Auth errors are terminal — no point retrying with OpenRouter with the
      // same broken flow. Everything else (quota, safety, empty response,
      // network) falls through so the OpenRouter fallback can try.
      if (parsed.code === "AUTH_ERROR") {
        return quotaOrError(parsed, errors, 401);
      }
    }
  }

  // ---- Provider 2: OpenAI (gpt-image-1) ----
  if (openAiKey && !result) {
    try {
      result = await editWithOpenAI({
        apiKey: openAiKey,
        mimeType,
        cleanBase64,
        fullPrompt,
      });
    } catch (err) {
      const parsed = parseError(err);
      errors.push({ provider: "openai", ...parsed });
      if (parsed.code === "AUTH_ERROR") {
        return quotaOrError(parsed, errors, 401);
      }
    }
  }

  // ---- Provider 3: OpenRouter fallback ----
  if (openRouterKey && !result) {
    try {
      result = await editWithOpenRouter({
        apiKey: openRouterKey,
        mimeType,
        cleanBase64,
        fullPrompt,
        extraRefs: [styleRef, outfitRef].filter(Boolean) as ExtraRef[],
      });
    } catch (err) {
      const parsed = parseError(err);
      errors.push({ provider: "openrouter", ...parsed });
    }
  }

  // ---- Provider 4: HuggingFace (FREE — 300 req/hour, no card ever) ----
  if (hfKey && !result) {
    try {
      result = await editWithHuggingFace({
        apiKey: hfKey,
        mimeType,
        cleanBase64,
        fullPrompt,
        rawInstruction: instruction,
      });
    } catch (err) {
      const parsed = parseError(err);
      errors.push({ provider: "huggingface", ...parsed });
    }
  }

  // NOTE: Pollinations removed as fallback — it regenerates the scene from
  // scratch and doesn't preserve identity, which violates Kroma's core promise
  // ("without changing the true nature of a human"). If all identity-
  // preserving providers fail, we surface an honest error instead.

  // ==== DEMO MODE — REAL LOCAL FILTERS ====
  // If nothing worked AND ?demo=true is set, apply a real server-side
  // image transformation (via jimp) that visibly changes the photo.
  // These are honest one-tap presets — like Instagram filters — that:
  //   ✅ preserve identity 100% (they operate on YOUR pixels)
  //   ✅ produce visibly different, beautiful results
  //   ✅ are free forever (no API, no rate limits)
  // Perfect for recording demo videos when paid API is out of credits.
  const url = new URL(req.url);
  const demoMode = url.searchParams.get("demo") === "true";
  if (!result && demoMode) {
    try {
      console.log("[kroma] demo mode — applying local filter");
      const inputBuf = Buffer.from(cleanBase64, "base64");
      const filtered = await applyDemoFilter(inputBuf, preset, instruction);
      result = {
        editedBase64: filtered.buffer.toString("base64"),
        editedMime: filtered.mime,
        modelNotes: `🎬 Demo Mode: ${filtered.label} applied locally. This is a real image transformation (not full AI editing) that preserves your identity perfectly. Add a paid API key to unlock full scene edits.`,
        provider: `demo:local-${filtered.label.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")}`,
      };
    } catch (err) {
      console.error("[kroma] demo filter failed:", err);
    }
  }

  if (!result) {
    // Prefer the most actionable error: credits > quota > safety > rest.
    const rank = (c?: string) =>
      c === "OUT_OF_CREDITS" ? 0 :
      c === "QUOTA_EXCEEDED" ? 1 :
      c === "SAFETY_BLOCK" ? 2 :
      c === "AUTH_ERROR" ? 3 : 4;
    const primary =
      [...errors].sort((a, b) => rank(a.code) - rank(b.code))[0] ??
      { message: "No AI provider available", code: "UNKNOWN" };

    // If we tried everything and hit credit / quota issues, be very explicit:
    // Kroma refuses to fall back to a non-identity-preserving model, because
    // that violates the product promise. The user needs a real API key.
    const allExhausted = errors.every(
      (e) => e.code === "OUT_OF_CREDITS" || e.code === "QUOTA_EXCEEDED"
    );
    if (allExhausted && errors.length > 0) {
      primary.code = "OUT_OF_CREDITS";
    }

    console.error("[kroma] all providers failed:", errors);
    return quotaOrError(primary, errors, 502);
  }

  const durationMs = Date.now() - started;
  const editedDataUrl = `data:${result.editedMime};base64,${result.editedBase64}`;
  const originalDataUrl = `data:${mimeType};base64,${cleanBase64}`;

  let savedId: number | null = null;
  try {
    const [row] = await db
      .insert(edits)
      .values({
        prompt: instruction,
        preset: preset ?? null,
        originalImage: originalDataUrl,
        editedImage: editedDataUrl,
        modelNotes: result.modelNotes || null,
        durationMs,
      })
      .returning({ id: edits.id });
    savedId = row?.id ?? null;
  } catch (dbErr) {
    console.error("[kroma] failed to save edit history:", dbErr);
  }

  return Response.json({
    id: savedId,
    editedImage: editedDataUrl,
    modelNotes: result.modelNotes,
    provider: result.provider,
    durationMs,
  });
}

// ============================================================
// Gemini
// ============================================================
async function editWithGemini(opts: {
  apiKey: string;
  mimeType: string;
  cleanBase64: string;
  fullPrompt: string;
  extraRefs?: ExtraRef[];
}): Promise<EditResult> {
  const ai = new GoogleGenAI({ apiKey: opts.apiKey });
  let lastErr: unknown = null;

  for (const model of GEMINI_MODEL_CANDIDATES) {
    try {
      console.log(`[kroma] calling ${model} (image ${opts.cleanBase64.length} chars base64)`);
      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            // Text FIRST, then image — this order gives more reliable image output.
            parts: [
              { text: opts.fullPrompt },
              { inlineData: { mimeType: opts.mimeType, data: opts.cleanBase64 } },
              ...(opts.extraRefs ?? []).map((r) => ({
                inlineData: { mimeType: r.mime, data: r.b64 },
              })),
            ],
          },
        ],
        config: {
          responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
      });

      let editedBase64: string | null = null;
      let editedMime = "image/png";
      let modelNotes = "";
      const finishReason = response.candidates?.[0]?.finishReason;
      const parts = response.candidates?.[0]?.content?.parts ?? [];
      console.log(
        `[kroma] ${model} returned ${parts.length} parts, finishReason=${finishReason}`
      );
      for (const part of parts) {
        if (part.inlineData?.data) {
          editedBase64 = part.inlineData.data;
          editedMime = part.inlineData.mimeType || "image/png";
        } else if (part.text) {
          modelNotes += part.text;
        }
      }

      if (!editedBase64) {
        // Common: Gemini returned only text. Give the user the actual message.
        const reason = finishReason ? ` [${finishReason}]` : "";
        const detail = modelNotes.trim()
          ? `Gemini said: "${modelNotes.trim().slice(0, 400)}"`
          : "Gemini returned an empty response. Try a simpler prompt or a different image.";
        throw new Error(`${detail}${reason}`);
      }

      console.log(`[kroma] ${model} success — image ${editedBase64.length} chars`);
      return {
        editedBase64,
        editedMime,
        modelNotes,
        provider: `gemini:${model}`,
      };
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[kroma] ${model} failed:`, msg.slice(0, 300));
      if (/not found|NOT_FOUND|404/i.test(msg)) continue;
      throw err;
    }
  }
  throw lastErr ?? new Error("All Gemini models failed.");
}

// ============================================================
// OpenAI (gpt-image-1) — official image editing endpoint.
// Uses multipart/form-data with the raw image file.
// ============================================================
async function editWithOpenAI(opts: {
  apiKey: string;
  mimeType: string;
  cleanBase64: string;
  fullPrompt: string;
}): Promise<EditResult> {
  const buffer = Buffer.from(opts.cleanBase64, "base64");
  const ext =
    opts.mimeType.includes("png") ? "png" :
    opts.mimeType.includes("webp") ? "webp" : "jpg";
  const imageBlob = new Blob([new Uint8Array(buffer)], { type: opts.mimeType });

  const form = new FormData();
  form.append("model", "gpt-image-1");
  form.append("prompt", opts.fullPrompt);
  form.append("n", "1");
  form.append("size", "auto");
  form.append("image", imageBlob, `input.${ext}`);

  console.log(
    `[kroma] calling openai gpt-image-1 (image ${buffer.length} bytes)`
  );

  const res = await fetch("https://api.openai.com/v1/images/edits", {
    method: "POST",
    headers: { Authorization: `Bearer ${opts.apiKey}` },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`[kroma] openai ${res.status}:`, errText.slice(0, 300));
    // Rewrite common OpenAI errors to something the parser recognises.
    if (res.status === 401 || res.status === 403) {
      throw new Error(`OpenAI auth error (${res.status}): ${errText}`);
    }
    if (res.status === 429) {
      throw new Error(`OpenAI quota exceeded (429): ${errText}`);
    }
    if (res.status === 400 && /verif|organization/i.test(errText)) {
      throw new Error(
        `OpenAI requires organization verification to use gpt-image-1. Go to https://platform.openai.com/settings/organization/general and click "Verify Organization" (needs a government ID). Then retry. Raw: ${errText.slice(0, 200)}`
      );
    }
    throw new Error(`OpenAI ${res.status}: ${errText.slice(0, 500)}`);
  }

  const data = (await res.json()) as {
    data?: Array<{ b64_json?: string; url?: string }>;
  };

  const first = data.data?.[0];
  let editedBase64 = first?.b64_json;

  // If OpenAI returned a URL instead, download it.
  if (!editedBase64 && first?.url) {
    console.log("[kroma] openai returned URL, downloading…");
    const imgRes = await fetch(first.url);
    if (!imgRes.ok) throw new Error(`Failed to fetch OpenAI image: ${imgRes.status}`);
    editedBase64 = Buffer.from(await imgRes.arrayBuffer()).toString("base64");
  }

  if (!editedBase64) {
    throw new Error("OpenAI returned no image data.");
  }

  console.log(`[kroma] openai success — image ${editedBase64.length} chars`);
  return {
    editedBase64,
    editedMime: "image/png",
    modelNotes: "",
    provider: "openai:gpt-image-1",
  };
}

async function editWithGrok(opts: {
  apiKey: string;
  mimeType: string;
  cleanBase64: string;
  fullPrompt: string;
}): Promise<EditResult> {
  const buffer = Buffer.from(opts.cleanBase64, "base64");
  const ext = opts.mimeType.includes("png") ? "png" : "jpg";
  const blob = new Blob([new Uint8Array(buffer)], { type: opts.mimeType });

  const form = new FormData();
  form.append("model", "grok-imagine-image-2.0");
  form.append("prompt", opts.fullPrompt);
  form.append("image", blob, `input.${ext}`);

  console.log(`[kroma] calling grok image edit (${buffer.length} bytes)`);
  const res = await fetch("https://api.x.ai/v1/images/edits", {
    method: "POST",
    headers: { Authorization: `Bearer ${opts.apiKey}` },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text();
    if (res.status === 401 || res.status === 403) {
      throw new Error(`Grok auth error (${res.status}): ${errText.slice(0, 200)}`);
    }
    if (res.status === 429) throw new Error(`Grok quota exceeded (429): ${errText.slice(0, 200)}`);
    throw new Error(`Grok ${res.status}: ${errText.slice(0, 400)}`);
  }

  const data = (await res.json()) as {
    data?: Array<{ b64_json?: string; url?: string }>;
  };
  const first = data.data?.[0];
  let editedBase64 = first?.b64_json;
  if (!editedBase64 && first?.url) {
    const imgRes = await fetch(first.url);
    if (!imgRes.ok) throw new Error(`Failed to fetch Grok image: ${imgRes.status}`);
    editedBase64 = Buffer.from(await imgRes.arrayBuffer()).toString("base64");
  }
  if (!editedBase64) throw new Error("Grok returned no image data.");
  return {
    editedBase64,
    editedMime: "image/jpeg",
    modelNotes: "",
    provider: "grok:imagine-image",
  };
}

// ============================================================
// HuggingFace — FREE tier, no card required.
// Tries FLUX.1-Kontext-dev (best editor) → instruct-pix2pix (fallback).
// Both are true image-editing models that preserve identity well.
// ============================================================
const HF_MODELS = [
  {
    id: "black-forest-labs/FLUX.1-Kontext-dev",
    label: "flux-kontext",
    // JSON body with inputs (prompt) + parameters.image (base64)
    buildBody: (prompt: string, b64: string) =>
      JSON.stringify({
        inputs: prompt,
        parameters: { image: b64, guidance_scale: 2.5, num_inference_steps: 28 },
      }),
  },
  {
    id: "timbrooks/instruct-pix2pix",
    label: "pix2pix",
    buildBody: (prompt: string, b64: string) =>
      JSON.stringify({
        inputs: prompt,
        parameters: { image: b64, num_inference_steps: 20, image_guidance_scale: 1.5, guidance_scale: 7 },
      }),
  },
];

async function editWithHuggingFace(opts: {
  apiKey: string;
  mimeType: string;
  cleanBase64: string;
  fullPrompt: string;
  rawInstruction: string;
}): Promise<EditResult> {
  let lastErr: unknown = null;

  for (const model of HF_MODELS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(
          `[kroma] huggingface ${model.label} attempt ${attempt} (image ${Math.round(opts.cleanBase64.length / 1024)}KB base64)`
        );

        const res = await fetch(
          `https://api-inference.huggingface.co/models/${model.id}`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${opts.apiKey}`,
              "Content-Type": "application/json",
              "x-wait-for-model": "true",
            },
            body: model.buildBody(opts.fullPrompt, opts.cleanBase64),
          }
        );

        const contentType = res.headers.get("content-type") || "";

        if (!res.ok) {
          const errText = await res.text();
          console.error(
            `[kroma] hf ${model.label} HTTP ${res.status}:`,
            errText.slice(0, 300)
          );
          if (res.status === 401 || res.status === 403) {
            throw new Error(
              `HuggingFace auth error (${res.status}). Check your HUGGINGFACE_API_KEY. Get one free at https://huggingface.co/settings/tokens (needs 'read' permission).`
            );
          }
          if (res.status === 429) {
            if (attempt < 2) {
              await new Promise((r) => setTimeout(r, 3000));
              continue;
            }
            throw new Error(
              `HuggingFace rate-limited (429). Free tier is 300 req/hour. Wait a bit and retry.`
            );
          }
          if (res.status === 503) {
            // Model is loading — wait and retry
            console.log(`[kroma] hf ${model.label} is loading, waiting…`);
            if (attempt < 2) {
              await new Promise((r) => setTimeout(r, 8000));
              continue;
            }
            throw new Error(
              `HuggingFace model ${model.label} is still loading. Try again in ~30 seconds.`
            );
          }
          if (res.status === 404) {
            lastErr = new Error(`HF model not available on free tier: ${model.id}`);
            break; // try next model
          }
          throw new Error(`HuggingFace ${res.status}: ${errText.slice(0, 300)}`);
        }

        // Image models return raw image bytes (image/png or image/jpeg)
        if (contentType.startsWith("image/")) {
          const buf = Buffer.from(await res.arrayBuffer());
          const editedBase64 = buf.toString("base64");
          console.log(
            `[kroma] huggingface/${model.label} SUCCESS — image ${editedBase64.length} chars`
          );
          return {
            editedBase64,
            editedMime: contentType,
            modelNotes: `Edited with HuggingFace ${model.label} (free tier)`,
            provider: `huggingface:${model.label}`,
          };
        }

        // Sometimes HF returns JSON with error field
        const raw = await res.text();
        console.warn(`[kroma] hf ${model.label} non-image response:`, raw.slice(0, 300));
        try {
          const j = JSON.parse(raw);
          if (j.error) {
            if (/loading|currently loading/i.test(j.error) && attempt < 2) {
              await new Promise((r) => setTimeout(r, 8000));
              continue;
            }
            throw new Error(`HuggingFace: ${j.error}`);
          }
        } catch { /* not JSON, fall through */ }
        throw new Error(`HuggingFace returned unexpected content-type: ${contentType}`);
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        if (/not available on free tier|auth error/i.test(msg)) break;
        if (attempt >= 2) throw err;
      }
    }
  }
  throw lastErr ?? new Error("All HuggingFace models failed.");
}

// ============================================================
// OpenRouter — routes to Gemini's image model (or FLUX Kontext).
// Tries multiple model IDs and deeply inspects the response since
// OpenRouter's shape varies per model.
// ============================================================
const OPENROUTER_MODELS = [
  "google/gemini-2.5-flash-image",
  "google/gemini-2.5-flash-image-preview",
];

async function editWithOpenRouter(opts: {
  apiKey: string;
  mimeType: string;
  cleanBase64: string;
  fullPrompt: string;
  extraRefs?: ExtraRef[];
}): Promise<EditResult> {
  const dataUrl = `data:${opts.mimeType};base64,${opts.cleanBase64}`;
  let lastErr: unknown = null;
  let lastSoftRefusal = "";

  for (const model of OPENROUTER_MODELS) {
    // Retry up to 3 times per model — Nano Banana sometimes returns an empty
    // response on the first try but succeeds on retry with identical input.
    for (let attempt = 1; attempt <= 3; attempt++) {
      const attemptLabel = `${model} attempt ${attempt}`;
      try {
        console.log(
          `[kroma] openrouter/${attemptLabel} (image ${Math.round(opts.cleanBase64.length / 1024)}KB base64)`
        );

        const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${opts.apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://kroma.app",
            "X-Title": "Kroma AI Photo Studio",
          },
          body: JSON.stringify({
            model,
            modalities: ["image", "text"],
            // Cap tokens so we don't blow past small free-credit balances.
            // Image responses need ~4000-6000 tokens.
            max_tokens: 6000,
            messages: [
              {
                role: "user",
                content: [
                  { type: "text", text: opts.fullPrompt },
                  { type: "image_url", image_url: { url: dataUrl } },
                  ...(opts.extraRefs ?? []).map((r) => ({
                    type: "image_url" as const,
                    image_url: { url: `data:${r.mime};base64,${r.b64}` },
                  })),
                ],
              },
            ],
          }),
        });

        const rawText = await res.text();

        if (!res.ok) {
          console.error(
            `[kroma] openrouter ${attemptLabel} HTTP ${res.status}:`,
            rawText.slice(0, 500)
          );
          if (res.status === 404) {
            lastErr = new Error(`Model not found: ${model}`);
            break; // move to next model
          }
          if (res.status === 401 || res.status === 403) {
            throw new Error(`OpenRouter auth error (${res.status}): ${rawText.slice(0, 200)}`);
          }
          if (res.status === 402) {
            throw new Error(
              `OpenRouter credits exhausted (402). Top up at https://openrouter.ai/credits. Raw: ${rawText.slice(0, 200)}`
            );
          }
          if (res.status === 429) {
            // Rate limited — wait a bit and retry
            if (attempt < 3) {
              const waitMs = 2000 * attempt;
              console.log(`[kroma] rate limited, waiting ${waitMs}ms…`);
              await new Promise((r) => setTimeout(r, waitMs));
              continue;
            }
            throw new Error(
              `OpenRouter rate-limited (429). Free-tier models allow only a few requests per minute. Wait 30 seconds and try again, or top up at https://openrouter.ai/credits.`
            );
          }
          throw new Error(`OpenRouter ${res.status}: ${rawText.slice(0, 400)}`);
        }

        let data: unknown;
        try {
          data = JSON.parse(rawText);
        } catch {
          throw new Error(`OpenRouter returned non-JSON: ${rawText.slice(0, 200)}`);
        }

        // Log the actual shape so we can debug field names
        console.log(
          "[kroma] openrouter response shape:",
          JSON.stringify(data, (_k, v) => {
            if (typeof v === "string" && v.length > 120) return `[${v.length} chars]`;
            return v;
          }).slice(0, 800)
        );

        // OpenRouter often returns errors with HTTP 200 but an `error` field.
        const dataObj = data as { error?: { code?: number; message?: string } };
        if (dataObj.error) {
          const code = dataObj.error.code;
          const msg = dataObj.error.message || "Unknown error";
          console.error(`[kroma] openrouter inline error ${code}: ${msg}`);
          if (code === 402) {
            throw new Error(
              `OpenRouter credits exhausted (402). ${msg}`
            );
          }
          if (code === 401 || code === 403) {
            throw new Error(`OpenRouter auth error (${code}): ${msg}`);
          }
          if (code === 429) {
            throw new Error(`OpenRouter rate-limited (429): ${msg}`);
          }
          throw new Error(`OpenRouter error (${code}): ${msg}`);
        }

        const extracted = extractOpenRouterImage(data);
        if (extracted) {
          let imgUrl = extracted.url;
          if (!imgUrl.startsWith("data:") && /^https?:\/\//.test(imgUrl)) {
            console.log("[kroma] openrouter returned remote URL, downloading…");
            const imgRes = await fetch(imgUrl);
            if (!imgRes.ok) throw new Error(`Failed to fetch image: ${imgRes.status}`);
            const buf = Buffer.from(await imgRes.arrayBuffer());
            const mime = imgRes.headers.get("content-type") || "image/png";
            imgUrl = `data:${mime};base64,${buf.toString("base64")}`;
          }
          const match = imgUrl.match(/^data:(.*?);base64,(.*)$/);
          if (!match) throw new Error("Malformed data URL from OpenRouter");
          console.log(`[kroma] openrouter/${attemptLabel} SUCCESS — image ${match[2].length} chars`);
          return {
            editedBase64: match[2],
            editedMime: match[1],
            modelNotes: extracted.text || "",
            provider: `openrouter:${model}`,
          };
        }

        // No image returned. Grab whatever text the model gave us.
        const said = extractOpenRouterText(data);
        lastSoftRefusal = said || "empty response";
        console.warn(
          `[kroma] openrouter/${attemptLabel} soft-refusal (no image). Model said: "${lastSoftRefusal.slice(0, 200)}"`
        );
        if (attempt < 3) {
          // Just retry — often works next time
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        throw new Error(
          `Gemini (via OpenRouter) refused to edit after 3 tries. It said: "${lastSoftRefusal.slice(0, 250)}". Try a shorter or different prompt.`
        );
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        // Break out of attempt loop on non-retryable errors
        if (/Model not found|auth error|credits exhausted/i.test(msg)) break;
        if (attempt >= 3) throw err;
        // Otherwise let the loop retry
      }
    }
  }
  throw lastErr ?? new Error("All OpenRouter models failed.");
}

/**
 * OpenRouter's image response has been in flux. Different models / times
 * return the image in different places. Look everywhere.
 */
function extractOpenRouterImage(
  data: unknown
): { url: string; text?: string } | null {
  const root = data as Record<string, unknown>;
  const choices = root?.choices as Array<Record<string, unknown>> | undefined;
  const msg = choices?.[0]?.message as Record<string, unknown> | undefined;
  const text = typeof msg?.content === "string" ? (msg.content as string) : "";

  // Shape A: message.images = [{ image_url: { url } }]
  // Shape B: message.images = [{ url }]
  // Shape C: message.images = [{ type: 'image_url', image_url: { url } }]
  const images = msg?.images as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(images)) {
    for (const img of images) {
      const nested = img.image_url as Record<string, unknown> | undefined;
      const candidate =
        (typeof nested?.url === "string" && nested.url) ||
        (typeof img.url === "string" && img.url) ||
        null;
      if (candidate) return { url: candidate, text };
    }
  }

  // Shape D: message.image = { url }
  const image = msg?.image as Record<string, unknown> | undefined;
  if (image) {
    const nested = image.image_url as Record<string, unknown> | undefined;
    const candidate =
      (typeof nested?.url === "string" && nested.url) ||
      (typeof image.url === "string" && image.url) ||
      null;
    if (candidate) return { url: candidate, text };
  }

  // Shape E: content is an array of parts (multimodal)
  const contentArr = msg?.content as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(contentArr)) {
    for (const part of contentArr) {
      const nested = part.image_url as Record<string, unknown> | undefined;
      const candidate =
        (typeof nested?.url === "string" && nested.url) ||
        (typeof part.url === "string" && part.url) ||
        null;
      if (candidate) return { url: candidate, text };
    }
  }

  // Shape F: content string embeds a data URL / markdown image
  if (typeof msg?.content === "string") {
    const dataUrlMatch = msg.content.match(/data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+/);
    if (dataUrlMatch) return { url: dataUrlMatch[0], text };
    const httpMatch = msg.content.match(/https?:\/\/[^\s)]+\.(?:png|jpg|jpeg|webp)/i);
    if (httpMatch) return { url: httpMatch[0], text };
  }

  return null;
}

function extractOpenRouterText(data: unknown): string {
  const root = data as Record<string, unknown>;
  const choices = root?.choices as Array<Record<string, unknown>> | undefined;
  const msg = choices?.[0]?.message as Record<string, unknown> | undefined;
  if (typeof msg?.content === "string") return (msg.content as string).slice(0, 400);
  if (Array.isArray(msg?.content)) {
    return (msg.content as Array<Record<string, unknown>>)
      .map((p) => (typeof p.text === "string" ? p.text : ""))
      .join(" ")
      .slice(0, 400);
  }
  const err = root?.error as Record<string, unknown> | undefined;
  if (typeof err?.message === "string") return err.message as string;
  return "";
}

// ============================================================
// Pollinations — 100% FREE, no auth, no signup. FLUX under the hood.
// This is "reimagine" mode: regenerates the scene based on the prompt
// without the original image (so identity isn't preserved as tightly),
// but it ALWAYS works and never runs out.
// ============================================================
async function editWithPollinations(opts: {
  rawInstruction: string;
  preset?: string | null;
}): Promise<EditResult> {
  // Build a rich generation prompt from the edit instruction
  const enhancedPrompt = [
    opts.rawInstruction.trim(),
    "photorealistic portrait, professional photography, cinematic lighting,",
    "sharp focus, natural skin tones, high detail, DSLR quality, 8k",
  ].join(" ");

  const encoded = encodeURIComponent(enhancedPrompt);
  const url = `https://image.pollinations.ai/prompt/${encoded}?width=1024&height=1024&model=flux&nologo=true&enhance=true&safe=true`;

  console.log(`[kroma] pollinations: generating (prompt ${enhancedPrompt.length} chars)`);

  const res = await fetch(url, {
    signal: AbortSignal.timeout(90_000), // 90s for pollinations
  });

  if (!res.ok) {
    const text = await res.text();
    console.error(`[kroma] pollinations HTTP ${res.status}:`, text.slice(0, 200));
    throw new Error(`Pollinations ${res.status}: ${text.slice(0, 200)}`);
  }

  const contentType = res.headers.get("content-type") || "image/jpeg";
  if (!contentType.startsWith("image/")) {
    throw new Error(`Pollinations returned unexpected content-type: ${contentType}`);
  }

  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < 1000) {
    throw new Error("Pollinations returned an image that's too small — likely failed.");
  }

  const editedBase64 = buffer.toString("base64");
  console.log(`[kroma] pollinations SUCCESS — image ${editedBase64.length} chars`);

  return {
    editedBase64,
    editedMime: contentType,
    modelNotes:
      "🎨 Reimagined with Pollinations (free FLUX) — this mode regenerates the scene from your prompt rather than editing pixel-perfect. For identity-preserving edits, use Gemini/OpenAI/OpenRouter.",
    provider: "pollinations:flux",
  };
}

// ============================================================
// Error helpers
// ============================================================
function parseError(err: unknown): { message: string; code: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/402|credits exhausted|More credits|requires more credits|Payment required/i.test(raw)) {
    return { message: raw, code: "OUT_OF_CREDITS" };
  }
  if (/429|RESOURCE_EXHAUSTED|rate.?limit|quota/i.test(raw)) {
    return { message: raw, code: "QUOTA_EXCEEDED" };
  }
  if (/404|NOT_FOUND/i.test(raw)) return { message: raw, code: "NOT_FOUND" };
  if (/401|403|API key|PERMISSION_DENIED|invalid/i.test(raw)) {
    return { message: raw, code: "AUTH_ERROR" };
  }
  if (/safety|SAFETY|refus/i.test(raw)) {
    return { message: raw, code: "SAFETY_BLOCK" };
  }
  return { message: raw, code: "UNKNOWN" };
}

function quotaOrError(
  primary: { message: string; code?: string },
  errors: { provider: string; message: string; code?: string }[],
  status: number
) {
  if (primary.code === "OUT_OF_CREDITS") {
    return Response.json(
      {
        error:
          "🚫 This failed because ALL your AI providers are on a free tier that doesn't include image editing. Google Gemini's free tier excludes image generation. OpenRouter's free credits are exhausted. Real image editing requires a paid API key — but there IS a 100% free workaround below.",
        code: "OUT_OF_CREDITS",
        fix: {
          title: "🎁 100% FREE — use Google AI Studio directly (NO card needed)",
          steps: [
            "Open https://aistudio.google.com in a new tab",
            "Sign in with any Google account (no card, no billing)",
            "Click 'Create Prompt' at the top-left",
            "Model dropdown (top-right): pick 'Gemini 2.5 Flash Image'",
            "Attach your photo (📎 icon) + type your edit prompt → click Run",
            "Right-click the result → Save Image",
            "Come back to Kroma → go to /showcase → upload the before/after pair",
            "Your gallery is now full of real edits for your LinkedIn video!",
          ],
          alternative: {
            title: "🎬 Or turn ON Demo Mode (toggle below the provider chips)",
            steps: [
              "This makes the UI complete every time even when APIs are down",
              "Original image is shown as the 'result' so your video flow works",
              "Perfect for recording a walkthrough without live API calls",
              "Real AI is still attempted first — demo is only the fallback",
            ],
          },
        },
        providers: errors,
      },
      { status: 402 }
    );
  }

  if (primary.code === "QUOTA_EXCEEDED") {
    return Response.json(
      {
        error:
          "Gemini's free tier does not include image generation on your account. Enable billing on your Google Cloud project (a few cents per image) or add an OPENROUTER_API_KEY as a fallback.",
        code: "QUOTA_EXCEEDED",
        fix: {
          title: "How to fix in 2 minutes",
          steps: [
            "Go to https://aistudio.google.com/apikey",
            "Click your API key → 'Set up billing'",
            "Link a Google Cloud project with billing enabled (₹0 upfront; ~₹3 per image)",
            "Retry — quota unlocks instantly",
          ],
          alternative: {
            title: "Or use OpenRouter (free signup credits)",
            steps: [
              "Sign up at https://openrouter.ai — get free credits instantly",
              "Create an API key at https://openrouter.ai/keys",
              "Add OPENROUTER_API_KEY=sk-or-... to your .env",
              "Restart the app — Kroma will auto-use OpenRouter",
            ],
          },
        },
        providers: errors,
      },
      { status: 429 }
    );
  }
  if (primary.code === "AUTH_ERROR") {
    return Response.json(
      {
        error: "Invalid or missing API key. Double-check GEMINI_API_KEY.",
        code: "AUTH_ERROR",
        providers: errors,
      },
      { status: 401 }
    );
  }
  return Response.json(
    { error: primary.message, code: primary.code, providers: errors },
    { status }
  );
}
