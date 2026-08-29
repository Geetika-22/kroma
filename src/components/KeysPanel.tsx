"use client";

import { useEffect, useState } from "react";
import { loadUserKeys, saveUserKeys, type UserKeys } from "@/lib/user-keys";

export function KeysPanel() {
  const [open, setOpen] = useState(false);
  const [keys, setKeys] = useState<UserKeys>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setKeys(loadUserKeys());
  }, []);

  const hasAny = !!(keys.gemini || keys.openrouter || keys.grok);

  const onSave = () => {
    saveUserKeys(keys);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="kroma-card rounded-3xl p-5">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between text-left"
      >
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.25em] text-violet-300">
            Your API keys
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {hasAny
              ? "Keys saved in this browser — used only for your edits"
              : "Paste a free Gemini / OpenRouter / Grok key to generate live edits"}
          </div>
        </div>
        <span className="text-violet-300 text-sm">{open ? "▴" : "▾"}</span>
      </button>

      {open && (
        <div className="mt-4 space-y-3">
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Keys stay in <b className="text-slate-200">your browser</b> (localStorage). They are sent
            only to Kroma&apos;s server for that one edit — never stored in our database.
          </p>

          <KeyField
            label="Google Gemini"
            hint="aistudio.google.com/apikey — free to create"
            placeholder="AIza..."
            value={keys.gemini || ""}
            onChange={(v) => setKeys({ ...keys, gemini: v })}
          />
          <KeyField
            label="OpenRouter"
            hint="openrouter.ai/keys"
            placeholder="sk-or-v1-..."
            value={keys.openrouter || ""}
            onChange={(v) => setKeys({ ...keys, openrouter: v })}
          />
          <KeyField
            label="Grok (xAI)"
            hint="console.x.ai — image edits via grok-imagine"
            placeholder="xai-..."
            value={keys.grok || ""}
            onChange={(v) => setKeys({ ...keys, grok: v })}
          />

          <button
            type="button"
            onClick={onSave}
            className="w-full py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest bg-violet-600/80 hover:bg-violet-500 text-white"
          >
            {saved ? "Saved in this browser ✓" : "Save keys on this device"}
          </button>
        </div>
      )}
    </div>
  );
}

function KeyField({
  label,
  hint,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <div className="text-[10px] uppercase tracking-widest font-bold text-slate-300 mb-1">
        {label}
      </div>
      <input
        type="password"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-black/40 border border-violet-400/20 focus:border-violet-400/60 focus:outline-none rounded-xl px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600"
      />
      <div className="text-[10px] text-slate-500 mt-1">{hint}</div>
    </label>
  );
}
