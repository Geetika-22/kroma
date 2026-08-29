"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { KromaLogo } from "@/components/KromaLogo";

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif|jfif)$/i;

function isImageFile(f: File): boolean {
  if (f.type.startsWith("image/")) return true;
  // Windows / OneDrive / some downloads leave type empty
  if (!f.type || f.type === "application/octet-stream") {
    return IMAGE_EXT.test(f.name);
  }
  return false;
}

export default function ShowcasePage() {
  const [before, setBefore] = useState<File | null>(null);
  const [after, setAfter] = useState<File | null>(null);
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null);
  const [afterUrl, setAfterUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [preset, setPreset] = useState("");
  const [status, setStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const beforeRef = useRef<HTMLInputElement>(null);
  const afterRef = useRef<HTMLInputElement>(null);

  const pick = (f: File | undefined, which: "before" | "after") => {
    if (!f) return;
    if (!isImageFile(f)) {
      setError(
        `That file doesn't look like an image (${f.name || "unknown"}). Use JPG, PNG, or WEBP. If it's from Google AI Studio, right-click the result → Save image as → PNG or JPG.`
      );
      return;
    }
    setError(null);
    const url = URL.createObjectURL(f);
    if (which === "before") {
      setBefore(f);
      setBeforeUrl(url);
    } else {
      setAfter(f);
      setAfterUrl(url);
    }
  };

  const submit = async () => {
    if (!before || !after || !prompt.trim()) {
      setError("Upload both images and enter the prompt used.");
      return;
    }
    setStatus("uploading");
    setError(null);
    try {
      const form = new FormData();
      form.append("before", before, before.name || "before.jpg");
      form.append("after", after, after.name || "after.jpg");
      form.append("prompt", prompt);
      if (preset) form.append("preset", preset);

      const res = await fetch("/api/showcase", { method: "POST", body: form });
      const contentType = res.headers.get("content-type") || "";
      const json = contentType.includes("application/json")
        ? await res.json()
        : { error: `Upload failed (${res.status}). Try smaller JPG files under 4 MB.` };
      if (!res.ok) throw new Error(json.error || "Upload failed");
      setStatus("success");
      setBefore(null);
      setAfter(null);
      setBeforeUrl(null);
      setAfterUrl(null);
      setPrompt("");
      setPreset("");
      if (beforeRef.current) beforeRef.current.value = "";
      if (afterRef.current) afterRef.current.value = "";
      setTimeout(() => setStatus("idle"), 2500);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
      setStatus("error");
    }
  };

  return (
    <main className="kroma-bg min-h-screen relative overflow-hidden">
      <div className="kroma-aurora absolute inset-0 opacity-40 pointer-events-none" />

      <nav className="relative z-10 flex items-center justify-between px-6 lg:px-10 py-5 border-b border-white/5">
        <Link href="/"><KromaLogo /></Link>
        <Link href="/" className="text-sm text-slate-300/80 hover:text-white transition">
          ← Back to editor
        </Link>
      </nav>

      <div className="relative z-10 max-w-3xl mx-auto px-6 lg:px-10 py-12">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-violet-400/30 bg-violet-500/10 text-violet-200 text-xs font-semibold uppercase tracking-[0.2em] mb-4">
            📸 Curator Mode
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-white mb-3">
            Add a <span className="kroma-gradient-text">showcase edit</span>
          </h1>
          <p className="text-slate-300/80 max-w-xl mx-auto">
            Upload a before + after pair. They appear in Kroma&apos;s gallery instantly.
          </p>
        </div>

        <div className="kroma-card rounded-3xl p-6 space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <UploadBox
                label="1. Original photo"
                filename={before?.name}
                url={beforeUrl}
                onClick={() => beforeRef.current?.click()}
              />
              <label className="mt-2 flex justify-center">
                <span className="text-xs font-semibold px-4 py-2 rounded-full border border-violet-400/40 bg-violet-500/10 text-violet-100 cursor-pointer hover:bg-violet-500/20">
                  Browse original…
                </span>
                <input
                  ref={beforeRef}
                  type="file"
                  accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.jfif,.bmp,.heic"
                  className="sr-only"
                  onChange={(e) => {
                    pick(e.target.files?.[0], "before");
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <div>
              <UploadBox
                label="2. Edited result"
                filename={after?.name}
                url={afterUrl}
                onClick={() => afterRef.current?.click()}
                accent
              />
              <label className="mt-2 flex justify-center">
                <span className="text-xs font-semibold px-4 py-2 rounded-full border border-pink-400/40 bg-pink-500/10 text-pink-100 cursor-pointer hover:bg-pink-500/20">
                  Browse edited…
                </span>
                <input
                  ref={afterRef}
                  type="file"
                  accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.jfif,.bmp,.heic"
                  className="sr-only"
                  onChange={(e) => {
                    pick(e.target.files?.[0], "after");
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-violet-300 mb-2 block">
              3. The prompt you used
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={2}
              placeholder="e.g. Change the background to a golden hour beach with soft bokeh"
              className="w-full bg-black/40 border border-violet-400/20 focus:border-violet-400/60 focus:outline-none rounded-2xl px-4 py-3 text-slate-100 placeholder:text-slate-500 resize-none"
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-widest text-violet-300 mb-2 block">
              4. Preset (optional)
            </label>
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value)}
              className="w-full bg-black/40 border border-violet-400/20 focus:border-violet-400/60 focus:outline-none rounded-2xl px-4 py-3 text-slate-100"
            >
              <option value="">— none —</option>
              <option value="enhance">✨ Auto Enhance</option>
              <option value="background">🌆 Change Background</option>
              <option value="studio">📸 Studio Portrait</option>
              <option value="outfit">👗 Change Outfit</option>
              <option value="cinematic">🎬 Cinematic Grade</option>
              <option value="bw">⚫ Black & White</option>
              <option value="restore">🖼️ Restore Old Photo</option>
              <option value="remove">🧽 Remove Object</option>
            </select>
          </div>

          <button
            type="button"
            onClick={submit}
            disabled={status === "uploading" || !before || !after || !prompt.trim()}
            className="kroma-btn-primary w-full py-4 rounded-2xl font-black uppercase tracking-widest text-sm text-white"
          >
            {status === "uploading" ? "Uploading…" : "✨ Add to Kroma Gallery"}
          </button>

          {status === "success" && (
            <div className="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-400/30 rounded-xl px-4 py-3">
              ✅ Added! <Link href="/#gallery" className="underline">View in the main gallery →</Link>
            </div>
          )}
          {error && (
            <div className="text-sm text-rose-300 bg-rose-500/10 border border-rose-400/30 rounded-xl px-4 py-3">
              {error}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function UploadBox({
  label,
  filename,
  url,
  onClick,
  accent,
}: {
  label: string;
  filename?: string;
  url: string | null;
  onClick: () => void;
  accent?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full aspect-square rounded-2xl border-2 border-dashed transition p-4 grid place-items-center text-center overflow-hidden ${
        accent
          ? "border-pink-400/40 hover:border-pink-400/80 hover:bg-pink-500/5"
          : "border-violet-400/30 hover:border-violet-400/70 hover:bg-violet-500/5"
      }`}
    >
      {url ? (
        <div className="w-full h-full flex flex-col">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={label} className="w-full flex-1 object-cover rounded-xl min-h-0" />
          <div className="text-[10px] text-slate-400 mt-2 truncate">{filename}</div>
        </div>
      ) : (
        <div>
          <div className="text-3xl mb-2">📤</div>
          <div className="text-sm font-semibold text-slate-200">{label}</div>
          <div className="text-xs text-slate-500 mt-1">JPG · PNG · WEBP</div>
        </div>
      )}
    </button>
  );
}
