"use client";

const LOOKS = [
  { emoji: "🌅", title: "Golden hour", line: "Warm light. Soft edges. You, unchanged." },
  { emoji: "🎬", title: "Film still", line: "Teal shadows. Orange highlights. Cinema in a tap." },
  { emoji: "🌃", title: "Neon night", line: "Rain on pavement. City glow. Same face." },
  { emoji: "📷", title: "Studio", line: "Clean backdrop. Soft key. Portfolio-ready." },
];

export function CreativeStrip() {
  return (
    <section className="relative z-10 px-6 lg:px-10 pb-16 max-w-6xl mx-auto">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {LOOKS.map((look, i) => (
          <div
            key={look.title}
            className="kroma-card rounded-3xl p-5 kroma-fade-up"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="text-2xl mb-3">{look.emoji}</div>
            <div className="text-sm font-semibold text-white tracking-wide">{look.title}</div>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{look.line}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
