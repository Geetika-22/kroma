"use client";

import { useEffect, useRef, useState } from "react";
import { KromaLogo } from "@/components/KromaLogo";
import { BeforeAfter } from "@/components/BeforeAfter";
import { FeaturedShowcase } from "@/components/FeaturedShowcase";
import { KROMA_PRESETS } from "@/lib/kroma-prompt";
import { SITE_CONFIG } from "@/lib/site-config";
import { KeysPanel } from "@/components/KeysPanel";
import { loadUserKeys, userKeyHeaders } from "@/lib/user-keys";
import { StudioAtmosphere, CreativeWhisper } from "@/components/StudioAtmosphere";
import { CreativeStrip } from "@/components/CreativeStrip";

type HistoryItem = {
  id: number;
  prompt: string;
  preset: string | null;
  editedImage: string;
  originalImage: string;
  durationMs: number | null;
  createdAt: string;
};

const EXAMPLE_PROMPTS = [
  "Change the background to a golden-hour beach with soft bokeh",
  "Make it look like a cinematic film still with warm teal-orange grading",
  "Put me in a cozy Tokyo street at night, neon reflections on wet pavement",
  "Turn the sky into a dramatic sunset with purple and pink clouds",
  "Studio portrait with a soft grey backdrop and rembrandt lighting",
];

export default function KromaPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [instruction, setInstruction] = useState("");
  const [preset, setPreset] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [notes, setNotes] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [errorFix, setErrorFix] = useState<{
    title: string;
    steps: string[];
    alternative?: { title: string; steps: string[] };
  } | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [usedProvider, setUsedProvider] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [providerStatus, setProviderStatus] = useState<{
    providers: { id: string; label: string; configured: boolean }[];
    anyConfigured: boolean;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const styleRefInput = useRef<HTMLInputElement>(null);
  const outfitRefInput = useRef<HTMLInputElement>(null);
  const [styleRef, setStyleRef] = useState<File | null>(null);
  const [stylePreview, setStylePreview] = useState<string | null>(null);
  const [outfitRef, setOutfitRef] = useState<File | null>(null);
  const [outfitPreview, setOutfitPreview] = useState<string | null>(null);

  const loadHistory = async () => {
    try {
      const res = await fetch("/api/history", { cache: "no-store" });
      const data = await res.json();
      setHistory(data.edits ?? []);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    loadHistory();
    fetch("/api/status")
      .then((r) => r.json())
      .then((s) => {
        setProviderStatus(s);
        const user = loadUserKeys();
        const userHas = !!(user.gemini || user.openrouter || user.grok);
        if (!s.anyConfigured && !userHas) setDemoMode(true);
      })
      .catch(() => {});
  }, []);

  const onPickFile = (f: File | null | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setError("Please upload an image file (PNG, JPG, WEBP).");
      return;
    }
    if (f.size > 8 * 1024 * 1024) {
      setError("Image is too large. Please keep it under 8 MB.");
      return;
    }
    setFile(f);
    setError(null);
    setResult(null);
    setNotes("");
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result as string);
    reader.readAsDataURL(f);
  };

  /**
   * Downscale large phone photos to max 2048px on the long side and re-encode
   * as JPEG (quality 0.9). Keeps uploads fast and under body-size limits
   * without visibly hurting the edit quality.
   */
  const compressImage = (f: File): Promise<File> =>
    new Promise((resolve, reject) => {
      const MAX_DIM = 2048;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (Math.max(width, height) <= MAX_DIM && f.size <= 3 * 1024 * 1024) {
            // Small enough — send as-is
            resolve(f);
            return;
          }
          const scale = MAX_DIM / Math.max(width, height);
          if (scale < 1) {
            width = Math.round(width * scale);
            height = Math.round(height * scale);
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) return reject(new Error("Canvas not supported"));
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              if (!blob) return reject(new Error("Compression failed"));
              resolve(new File([blob], f.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }));
            },
            "image/jpeg",
            0.9
          );
        };
        img.onerror = () => reject(new Error("Could not read image"));
        img.src = reader.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(f);
    });

  const submit = async () => {
    if (!file) {
      setError("Upload a photo first.");
      return;
    }
    if (!instruction.trim() && !preset) {
      setError("Type an instruction or pick a preset.");
      return;
    }
    setError(null);
    setErrorFix(null);
    setErrorCode(null);
    setLoading(true);
    setResult(null);
    setNotes("");

    try {
      // Client-side compression → smaller payload, no body-size errors
      const compressed = await compressImage(file);

      const form = new FormData();
      form.append("image", compressed);
      form.append(
        "instruction",
        instruction.trim() || `Apply the ${preset} preset as described.`
      );
      if (preset) form.append("preset", preset);
      if (styleRef) form.append("styleRef", await compressImage(styleRef));
      if (outfitRef) form.append("outfitRef", await compressImage(outfitRef));

      const editUrl = demoMode ? "/api/edit?demo=true" : "/api/edit";
      const res = await fetch(editUrl, {
        method: "POST",
        body: form,
        headers: userKeyHeaders(loadUserKeys()),
      });

      // Robust response parsing — the server sometimes returns HTML (e.g. on
      // 413 / 504 / platform errors). Don't blindly call res.json().
      const contentType = res.headers.get("content-type") || "";
      let json: {
        error?: string;
        fix?: {
          title: string;
          steps: string[];
          alternative?: { title: string; steps: string[] };
        };
        code?: string;
        modelNotes?: string;
        editedImage?: string;
        durationMs?: number;
        provider?: string;
      } = {};

      if (contentType.includes("application/json")) {
        json = await res.json();
      } else {
        const text = await res.text();
        console.error("[kroma] non-JSON response:", res.status, text.slice(0, 300));
        json = {
          error:
            res.status === 413
              ? "Image is too large. Try a smaller photo (under 8 MB)."
              : res.status === 504 || res.status === 408
                ? "The edit took too long. Try again with a simpler prompt or smaller image."
                : `Server returned ${res.status}. Please try again in a moment.`,
        };
      }

      if (!res.ok) {
        // Show the ACTUAL server error (not a generic fallback) so the user
        // sees quota / soft-refusal / auth issues clearly.
        setError(json.error || `Edit failed with status ${res.status}.`);
        setErrorFix(json.fix || null);
        setErrorCode(json.code || null);
        setNotes(json.modelNotes || "");
        return;
      }

      if (!json.editedImage) {
        setError(
          json.modelNotes
            ? `The AI didn't return an image. It said: "${json.modelNotes.slice(0, 300)}"`
            : "The AI didn't return an image on this try. Try again — Nano Banana sometimes needs a second attempt, or rephrase your prompt to be shorter and more direct."
        );
        return;
      }

      setResult(json.editedImage);
      setNotes(json.modelNotes || "");
      setDuration(json.durationMs || null);
      setUsedProvider(json.provider || null);
      loadHistory();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const download = () => {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result;
    a.download = `kroma-${Date.now()}.png`;
    a.click();
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setInstruction("");
    setPreset(null);
    setNotes("");
    setError(null);
    setStyleRef(null);
    setStylePreview(null);
    setOutfitRef(null);
    setOutfitPreview(null);
  };

  const pickRef = (f: File | undefined, kind: "style" | "outfit") => {
    if (!f) return;
    if (!f.type.startsWith("image/") && !/\.(jpe?g|png|webp|gif|jfif)$/i.test(f.name)) {
      setError("Please choose a JPG or PNG for the reference image.");
      return;
    }
    const url = URL.createObjectURL(f);
    if (kind === "style") {
      setStyleRef(f);
      setStylePreview(url);
    } else {
      setOutfitRef(f);
      setOutfitPreview(url);
    }
  };

  return (
    <main className="kroma-bg min-h-screen relative overflow-hidden">
      <StudioAtmosphere />

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 lg:px-10 py-5 border-b border-white/5 backdrop-blur-md bg-black/20 sticky top-0">
        <KromaLogo />
        <div className="hidden md:flex items-center gap-6 text-sm text-slate-300/70">
          <a href="#editor" className="kroma-nav-link hover:text-white transition">Editor</a>
          <a href="#featured" className="kroma-nav-link hover:text-white transition">Featured</a>
          <a href="#how" className="kroma-nav-link hover:text-white transition">How it works</a>
          <a href="#gallery" className="kroma-nav-link hover:text-white transition">Gallery</a>
          <a href="/about" className="kroma-nav-link hover:text-white transition">About</a>
        </div>
        <a
          href="https://aistudio.google.com/apikey"
          target="_blank"
          rel="noreferrer"
          className="hidden md:inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full border border-violet-400/30 text-violet-200 hover:bg-violet-500/10 transition"
        >
          <span className="relative w-2 h-2 rounded-full bg-emerald-400 kroma-pulse text-emerald-400" />
          Powered by Gemini 2.5
        </a>
      </nav>

      {/* Hero */}
      <section className="relative z-10 px-6 lg:px-10 pt-16 pb-10 text-center max-w-5xl mx-auto kroma-fade-up">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 text-violet-200 text-xs font-semibold uppercase tracking-[0.2em] mb-6">
          ✨ Your pocket studio
        </div>
        <h1 className="kroma-display text-5xl md:text-7xl font-semibold tracking-tight leading-[1.08] kroma-gradient-text">
          The smartest way
          <br />
          to edit, enhance,
          <br />
          and reimagine your image.
        </h1>
        <p className="mt-6 text-slate-300/80 text-lg md:text-xl max-w-2xl mx-auto">
          Play with light, place, and mood —
          <span className="text-white"> without ever changing the true nature of a human or object.</span>
        </p>
        <CreativeWhisper />

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-400">
          <Badge>🔒 Face preserved</Badge>
          <Badge>✋ No extra fingers</Badge>
          <Badge>🧬 Identity locked</Badge>
          <Badge>⚡ ~5s per edit</Badge>
        </div>
        <a
          href="#editor"
          className="kroma-btn-primary mt-8 inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-sm font-bold tracking-wide text-white"
        >
          Open the studio
        </a>
      </section>

      <div className="relative z-10 kroma-marquee py-3 mb-8 border-y border-white/5 bg-white/[0.02]">
        <div className="kroma-marquee-track text-[11px] uppercase tracking-[0.35em] text-violet-200/70 font-semibold">
          {["Reimagine", "Golden hour", "Cinematic", "Studio light", "Neon night", "Keep the face", "Change the world", "Restore", "Outfit", "Mood", "Reimagine", "Golden hour", "Cinematic", "Studio light", "Neon night", "Keep the face", "Change the world", "Restore"].map((w, i) => (
            <span key={`${w}-${i}`}>{w} ·</span>
          ))}
        </div>
      </div>

      <CreativeStrip />

      {/* Editor */}
      <section id="editor" className="relative z-10 px-4 lg:px-10 pb-20">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-5 gap-6">
          {/* Left column: input */}
          <div className="lg:col-span-2 space-y-5">
            {/* Upload */}
            <div className="kroma-card rounded-3xl p-5">
              <Label>1. Upload Photo</Label>
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onPickFile(e.target.files?.[0])}
              />
              {!preview ? (
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    onPickFile(e.dataTransfer.files?.[0]);
                  }}
                  className="w-full aspect-[4/3] rounded-2xl border-2 border-dashed border-violet-400/30 hover:border-violet-400/70 hover:bg-violet-500/5 transition grid place-items-center text-center px-6"
                >
                  <div>
                    <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/30 to-pink-500/30 grid place-items-center mb-3">
                      <svg viewBox="0 0 24 24" className="w-7 h-7 text-violet-200" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                    </div>
                    <div className="text-slate-200 font-semibold">Drop a photo or click to upload</div>
                    <div className="text-xs text-slate-500 mt-1">PNG · JPG · WEBP · up to 8 MB</div>
                  </div>
                </button>
              ) : (
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="preview" className="w-full rounded-2xl" />
                  <button
                    onClick={reset}
                    className="absolute top-3 right-3 px-3 py-1.5 text-xs font-semibold rounded-full bg-black/70 backdrop-blur border border-white/20 hover:bg-black/90"
                  >
                    Change photo
                  </button>
                </div>
              )}
            </div>

            <KeysPanel />

            {/* Reference images */}
            <div className="kroma-card rounded-3xl p-5">
              <Label>Optional references</Label>
              <p className="text-[11px] text-slate-400 mb-3 -mt-1">
                Recreate a look you saw online, or dress the person in a specific outfit. Face stays yours.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <input
                    ref={styleRefInput}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => pickRef(e.target.files?.[0], "style")}
                  />
                  <button
                    type="button"
                    onClick={() => styleRefInput.current?.click()}
                    className="w-full aspect-square rounded-2xl border-2 border-dashed border-sky-400/30 hover:border-sky-400/70 hover:bg-sky-500/5 transition overflow-hidden grid place-items-center p-2"
                  >
                    {stylePreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={stylePreview} alt="style ref" className="w-full h-full object-cover rounded-xl" />
                    ) : (
                      <div className="text-center px-2">
                        <div className="text-xl mb-1">🎯</div>
                        <div className="text-[11px] font-semibold text-slate-200">Recreate this look</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">mood · vibe · scene</div>
                      </div>
                    )}
                  </button>
                  {styleRef && (
                    <button type="button" onClick={() => { setStyleRef(null); setStylePreview(null); }} className="mt-1 w-full text-[10px] text-slate-400 hover:text-white">
                      Remove
                    </button>
                  )}
                </div>
                <div>
                  <input
                    ref={outfitRefInput}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => pickRef(e.target.files?.[0], "outfit")}
                  />
                  <button
                    type="button"
                    onClick={() => outfitRefInput.current?.click()}
                    className="w-full aspect-square rounded-2xl border-2 border-dashed border-pink-400/30 hover:border-pink-400/70 hover:bg-pink-500/5 transition overflow-hidden grid place-items-center p-2"
                  >
                    {outfitPreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={outfitPreview} alt="outfit ref" className="w-full h-full object-cover rounded-xl" />
                    ) : (
                      <div className="text-center px-2">
                        <div className="text-xl mb-1">👗</div>
                        <div className="text-[11px] font-semibold text-slate-200">Outfit / dress</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">wear this clothing</div>
                      </div>
                    )}
                  </button>
                  {outfitRef && (
                    <button type="button" onClick={() => { setOutfitRef(null); setOutfitPreview(null); }} className="mt-1 w-full text-[10px] text-slate-400 hover:text-white">
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="kroma-card rounded-3xl p-5">
              <Label>2. Pick a Preset (optional)</Label>
              <div className="grid grid-cols-2 gap-2">
                {KROMA_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPreset(preset === p.id ? null : p.id)}
                    className={`kroma-chip rounded-xl px-3 py-2.5 text-left text-sm font-medium ${
                      preset === p.id ? "active" : "text-slate-200"
                    }`}
                  >
                    <span className="mr-1.5">{p.emoji}</span>
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="kroma-card rounded-3xl p-5">
              <Label>3. Describe Your Edit</Label>
              <textarea
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                rows={4}
                placeholder="e.g. Change the background to a cherry blossom garden at sunset, keep me exactly the same"
                className="w-full bg-black/40 border border-violet-400/20 focus:border-violet-400/60 focus:outline-none rounded-2xl px-4 py-3 text-slate-100 placeholder:text-slate-500 resize-none"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {EXAMPLE_PROMPTS.map((ex) => (
                  <button
                    key={ex}
                    onClick={() => setInstruction(ex)}
                    className="text-[11px] text-violet-200/80 hover:text-white px-2.5 py-1 rounded-full bg-violet-500/10 hover:bg-violet-500/20 border border-violet-400/20"
                  >
                    {ex.length > 42 ? ex.slice(0, 42) + "…" : ex}
                  </button>
                ))}
              </div>

              {providerStatus && (
                <div className="mt-4 flex flex-wrap gap-2 text-[10px] uppercase tracking-widest font-bold">
                  {providerStatus.providers.map((p) => (
                    <span
                      key={p.id}
                      className={`px-2.5 py-1 rounded-full border ${
                        p.configured
                          ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-300"
                          : "border-white/10 bg-white/5 text-slate-500"
                      }`}
                    >
                      <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 align-middle ${p.configured ? "bg-emerald-400" : "bg-slate-600"}`} />
                      {p.label}
                    </span>
                  ))}
                </div>
              )}

              {providerStatus && !providerStatus.anyConfigured && (
                <div className="mt-3 text-xs text-amber-200/90 bg-amber-500/10 border border-amber-400/30 rounded-xl px-3 py-2 leading-relaxed">
                  🔑 No AI key detected yet. Add <code className="text-amber-100">GEMINI_API_KEY</code> (free),{" "}
                  <code className="text-amber-100">OPENROUTER_API_KEY</code>, or{" "}
                  <code className="text-amber-100">HF_API_KEY</code> to your environment and restart. Until then, edits use a local preview effect.
                </div>
              )}

              <div className="mt-4 rounded-2xl border border-fuchsia-400/25 bg-fuchsia-500/5 p-3 flex items-start gap-3">
                <button
                  onClick={() => setDemoMode(!demoMode)}
                  role="switch"
                  aria-checked={demoMode}
                  className={`relative w-10 h-6 rounded-full transition flex-shrink-0 ${
                    demoMode ? "bg-gradient-to-r from-violet-500 to-pink-500" : "bg-white/10"
                  }`}
                >
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition ${demoMode ? "left-[18px]" : "left-0.5"}`} />
                </button>
                <div className="flex-1">
                  <div className="text-xs font-bold uppercase tracking-widest text-fuchsia-200 mb-0.5">
                    Local preview {demoMode && <span className="ml-1 text-emerald-300">ON</span>}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {demoMode
                      ? "Real local filters (B&W, cinematic, studio, enhance). Face stays yours. Not a full AI scene swap."
                      : "Turn on if paid providers are out of credits."}
                  </p>
                </div>
              </div>

              <button
                onClick={submit}
                disabled={loading || !file}
                className="kroma-btn-primary mt-5 w-full py-4 rounded-2xl font-black uppercase tracking-widest text-sm text-white"
              >
                {loading ? "Painting your vision…" : "✦ Generate with Kroma"}
              </button>

              {error && (
                <div className="mt-4 rounded-2xl overflow-hidden border border-rose-400/30 bg-rose-500/5">
                  <div className="px-4 py-3 border-b border-rose-400/20 flex items-center gap-2">
                    <div className="text-sm font-semibold text-rose-200 flex-1">Something went wrong</div>
                    <button onClick={submit} disabled={loading || !file} className="text-[10px] uppercase tracking-widest font-bold px-3 py-1.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-600">
                      Try again
                    </button>
                  </div>
                  <div className="px-4 py-3 text-sm text-slate-300 leading-relaxed break-words">{error}</div>
                  {errorFix && (
                    <div className="px-4 py-4 bg-black/30 border-t border-rose-400/20 text-sm text-slate-200">
                      <div className="text-xs uppercase tracking-widest text-emerald-300 font-bold mb-2">{errorFix.title}</div>
                      <ol className="list-decimal list-inside space-y-1">
                        {errorFix.steps.map((s) => <li key={s}>{s}</li>)}
                      </ol>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="kroma-card rounded-3xl p-5 min-h-[520px] flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <Label className="mb-0">Result</Label>
                {result && (
                  <div className="flex items-center gap-2 flex-wrap">
                    {usedProvider && (
                      <span className="text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-full bg-violet-500/15 text-violet-200 border border-violet-400/30">
                        via {usedProvider}
                      </span>
                    )}
                    {duration && <span className="text-xs text-slate-400">{(duration / 1000).toFixed(1)}s</span>}
                    <button onClick={download} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-600">
                      Download
                    </button>
                  </div>
                )}
              </div>

              {loading && (
                <div className="flex-1 grid place-items-center">
                  <div className="w-full max-w-md">
                    <div className="kroma-shimmer h-64 w-full rounded-2xl" />
                    <div className="mt-6 text-center text-violet-200 font-semibold">Analyzing your photo…</div>
                  </div>
                </div>
              )}

              {!loading && !result && preview && (
                <div className="flex-1 grid place-items-center text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={preview} alt="preview" className="rounded-2xl opacity-40 max-h-80 mx-auto" />
                  <div className="mt-4 text-slate-400">Your edit will appear here.</div>
                </div>
              )}

              {!loading && !result && !preview && (
                <div className="flex-1 grid place-items-center text-center">
                  <div>
                    <h3 className="text-xl font-bold text-white">A blank canvas. Your move.</h3>
                    <p className="text-slate-400 mt-2 text-sm max-w-xs mx-auto">
                      Upload a photo, describe your vision, and Kroma will reimagine it — while keeping you exactly you.
                    </p>
                  </div>
                </div>
              )}

              {!loading && result && preview && (
                <div>
                  <BeforeAfter before={preview} after={result} />
                  {notes && (
                    <div className="mt-4 p-4 rounded-2xl bg-violet-500/5 border border-violet-400/20 text-sm text-slate-300">
                      {notes}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <FeaturedShowcase />

      <section id="how" className="relative z-10 px-6 lg:px-10 pb-24 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-black text-white">
            How <span className="kroma-gradient-text">Kroma</span> keeps you… you.
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          <Feature icon="🧬" title="Identity Lock" body="Every prompt is wrapped with strict identity-preservation rules — face, features and body proportions stay faithful." />
          <Feature icon="✋" title="Anatomy Guard" body="Explicit constraints prevent extra fingers, warped hands, or missing limbs." />
          <Feature icon="🎯" title="Intent Aware" body="Presets isolate the change you asked for from everything else." />
        </div>
      </section>

      {history.length > 0 && (
        <section id="gallery" className="relative z-10 px-6 lg:px-10 pb-24 max-w-7xl mx-auto">
          <div className="flex items-end justify-between mb-6 flex-wrap gap-3">
            <div>
              <h2 className="text-3xl md:text-4xl font-black text-white">Recent creations</h2>
              <p className="text-slate-400 text-sm mt-1">
                {history.length} edit{history.length !== 1 ? "s" : ""} · tap one to compare before / after
              </p>
            </div>
            <button
              onClick={async () => {
                if (!confirm("Delete ALL edits from your gallery?")) return;
                await fetch("/api/history?all=true", { method: "DELETE" });
                loadHistory();
              }}
              className="text-xs font-semibold px-3 py-2 rounded-full border border-rose-400/40 text-rose-200"
            >
              Clear all
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {history.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={async () => {
                  setPreview(h.originalImage);
                  setResult(h.editedImage);
                  setInstruction(h.prompt);
                  setPreset(h.preset);
                  setNotes("");
                  setError(null);
                  try {
                    const res = await fetch(h.originalImage);
                    const blob = await res.blob();
                    setFile(new File([blob], "original.jpg", { type: blob.type || "image/jpeg" }));
                  } catch {
                    setFile(null);
                  }
                  document.getElementById("editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className="kroma-card rounded-2xl overflow-hidden group relative text-left"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={h.editedImage} alt={h.prompt} className="w-full aspect-square object-cover" />
                <span
                  role="button"
                  onClick={async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    await fetch(`/api/history?id=${h.id}`, { method: "DELETE" });
                    loadHistory();
                  }}
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 grid place-items-center"
                >
                  ✕
                </span>
                <div className="p-3 text-xs text-slate-300 line-clamp-2">{h.prompt}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      <footer className="relative z-10 border-t border-white/5 px-6 lg:px-10 py-12 text-center">
        <KromaLogo className="justify-center mb-4" />
        <p className="text-sm text-slate-300 max-w-md mx-auto">
          The smartest way to edit, enhance, and reimagine your image.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <a href={`mailto:${SITE_CONFIG.email}`} className="text-xs font-semibold px-4 py-2 rounded-full border border-violet-400/30 bg-violet-500/10 text-violet-200">
            {SITE_CONFIG.email}
          </a>
          <a href={SITE_CONFIG.linkedin} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold px-4 py-2 rounded-full border border-sky-400/30 bg-sky-500/10 text-sky-200">
            LinkedIn
          </a>
          <a href={SITE_CONFIG.github} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold px-4 py-2 rounded-full border border-white/20 bg-white/5 text-white">
            GitHub
          </a>
        </div>
        <p className="text-xs text-slate-500 mt-6">
          Built with 💜 by <b className="text-slate-300">Geetika</b> — 2nd-year CSBS student
        </p>
      </footer>
    </main>
  );
}

function Label({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`text-[11px] font-bold uppercase tracking-[0.25em] text-violet-300 mb-3 ${className}`}>
      {children}
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-slate-300">{children}</span>
  );
}

function Feature({ icon, title, body }: { icon: string; title: string; body: string }) {
  return (
    <div className="kroma-card rounded-3xl p-6">
      <div className="text-3xl mb-3">{icon}</div>
      <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
      <p className="text-sm text-slate-400 leading-relaxed">{body}</p>
    </div>
  );
}