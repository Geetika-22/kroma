export function KromaLogo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="relative w-9 h-9">
        <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 blur-md opacity-70" />
        <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 grid place-items-center">
          <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 4h4l4 8-4 8H4l4-8-4-8z" />
            <path d="M14 4h6l-4 8 4 8h-6" opacity="0.6" />
          </svg>
        </div>
      </div>
      <div className="flex flex-col leading-none">
        <span className="text-xl font-black tracking-tight kroma-gradient-text">Kroma</span>
        <span className="text-[10px] text-violet-300/70 uppercase tracking-[0.2em] font-semibold">AI Photo Studio</span>
      </div>
    </div>
  );
}
