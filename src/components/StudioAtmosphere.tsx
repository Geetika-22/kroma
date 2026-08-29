"use client";

export function StudioAtmosphere() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" aria-hidden>
      <div className="kroma-aurora absolute inset-0 opacity-50" />
      <div className="kroma-grain absolute inset-0 opacity-[0.18]" />
      <span className="kroma-orb kroma-orb-a" />
      <span className="kroma-orb kroma-orb-b" />
      <span className="kroma-orb kroma-orb-c" />
      <span className="kroma-sparkle" style={{ top: "18%", left: "12%", animationDelay: "0s" }} />
      <span className="kroma-sparkle" style={{ top: "28%", right: "16%", animationDelay: "1.4s" }} />
      <span className="kroma-sparkle" style={{ top: "62%", left: "8%", animationDelay: "2.2s" }} />
      <span className="kroma-sparkle" style={{ bottom: "18%", right: "22%", animationDelay: "0.7s" }} />
      <span className="kroma-sparkle" style={{ top: "44%", left: "48%", animationDelay: "3s" }} />
    </div>
  );
}

const WHISPERS = [
  "Turn dusk into cinema.",
  "Keep the face. Change the world.",
  "A studio in your pocket.",
  "Reimagine without rewriting you.",
  "Golden hour, on demand.",
];

export function CreativeWhisper() {
  return (
    <div className="kroma-whisper mt-5 h-7 overflow-hidden text-sm text-violet-200/80">
      <div className="kroma-whisper-track">
        {[...WHISPERS, WHISPERS[0]].map((line, i) => (
          <div key={`${line}-${i}`} className="h-7 flex items-center justify-center tracking-wide">
            {line}
          </div>
        ))}
      </div>
    </div>
  );
}
