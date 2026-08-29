"use client";

import { SITE_CONFIG } from "@/lib/site-config";

export function FeaturedShowcase() {
  return (
    <section id="featured" className="relative z-10 px-6 lg:px-10 pb-24 max-w-5xl mx-auto">
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-400/30 bg-amber-500/10 text-amber-200 text-xs font-semibold uppercase tracking-[0.2em] mb-4">
          🚧 Live Demo · Coming Soon
        </div>
        <h2 className="text-4xl md:text-5xl font-black text-white mb-3">
          Built by an <span className="kroma-gradient-text">18-year-old</span>. On a budget.
        </h2>
        <p className="text-slate-300/80 max-w-2xl mx-auto text-lg">
          Kroma&apos;s AI pipeline is production-ready — it just needs a paid API key to make new edits live.
          Right now I&apos;m saving up.
        </p>
      </div>

      <div className="kroma-card rounded-3xl p-6 md:p-8">
        <div className="grid md:grid-cols-2 gap-6 items-start">
          {/* Left: the situation */}
          <div>
            <div className="text-xs uppercase tracking-widest font-bold text-violet-300 mb-3">
              The honest truth
            </div>
            <h3 className="text-xl font-bold text-white mb-3">
              Every serious AI image editor costs money.
            </h3>
            <p className="text-slate-300/90 text-sm leading-relaxed mb-4">
              Google Gemini 2.5, OpenAI gpt-image-1, FLUX Kontext — they all cost around{" "}
              <b className="text-white">$0.005–$0.04 per edit</b>. I&apos;m a 2nd-year CSBS student who just turned 18
              and doesn&apos;t have a credit card yet. My initial OpenRouter free credits ran out after a few test edits.
            </p>
            <p className="text-slate-300/90 text-sm leading-relaxed">
              So instead of showing you fake AI-generated demos that don&apos;t look real,{" "}
              <b className="text-white">I&apos;m being honest.</b> The engineering under the hood is 100% real — you can
              read the code on GitHub. Live edits unlock as soon as I can save up{" "}
              <b className="kroma-gradient-text">$5</b>.
            </p>
          </div>

          {/* Right: what's real vs coming soon */}
          <div className="space-y-3">
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/5 p-4">
              <div className="text-xs uppercase tracking-widest font-bold text-emerald-300 mb-2">
                ✅ Fully working right now
              </div>
              <ul className="text-sm text-slate-300 space-y-1.5">
                <li>→ Complete Next.js 16 + TypeScript app</li>
                <li>→ Multi-provider AI pipeline with automatic fallback</li>
                <li>→ Identity-preservation prompt engine</li>
                <li>→ Beautiful UI with before/after slider</li>
                <li>→ PostgreSQL edit history + gallery</li>
                <li>→ Curator mode to import external edits</li>
                <li>→ Local demo filters (B&W, cinematic, studio)</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-amber-400/30 bg-amber-500/5 p-4">
              <div className="text-xs uppercase tracking-widest font-bold text-amber-300 mb-2">
                🚧 Unlocks with $5 API top-up
              </div>
              <ul className="text-sm text-slate-300 space-y-1.5">
                <li>→ Live background swap</li>
                <li>→ Live outfit change</li>
                <li>→ Real cinematic grading</li>
                <li>→ Photo restoration</li>
              </ul>
            </div>
          </div>
        </div>

        {/* CTA row */}
        <div className="mt-6 pt-6 border-t border-white/10 flex flex-wrap gap-3 items-center justify-between">
          <div className="text-sm text-slate-400">
            <b className="text-white">Want to help?</b> Follow me on LinkedIn and I&apos;ll DM you the live demo when it&apos;s ready.
          </div>
          <div className="flex gap-2">
            <a
              href="/about"
              className="text-xs font-semibold px-4 py-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 text-white"
            >
              📖 Read the story
            </a>
            <a
              href={SITE_CONFIG.githubRepo}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold px-4 py-2 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 hover:opacity-90 text-white"
            >
              🐙 View code
            </a>
          </div>
        </div>
      </div>

      {/* Trust signals row */}
      <div className="mt-10 kroma-card rounded-3xl p-6">
        <div className="text-xs uppercase tracking-widest font-bold text-violet-300 mb-3">
          Next ideas for Kroma
        </div>
        <ul className="text-sm text-slate-300 grid md:grid-cols-2 gap-2">
          <li>→ Face-crop lock so the model never redraws identity</li>
          <li>→ Batch studio: one prompt on 10 photos</li>
          <li>→ Share links for before/after (`/e/id`)</li>
          <li>→ LinkedIn / passport / festival prompt packs</li>
          <li>→ Compare Gemini vs Grok side by side</li>
          <li>→ Mobile PWA — Add to Home Screen</li>
        </ul>
      </div>

      <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
        <StatCard number="4" label="AI providers wired" />
        <StatCard number="8" label="Smart presets" />
        <StatCard number="~5s" label="Per edit (with API)" />
        <StatCard number="₹0" label="Spent to build" />
      </div>
    </section>
  );
}

function StatCard({ number, label }: { number: string; label: string }) {
  return (
    <div className="kroma-card rounded-2xl p-4">
      <div className="text-2xl md:text-3xl font-black kroma-gradient-text">{number}</div>
      <div className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold mt-1">
        {label}
      </div>
    </div>
  );
}
