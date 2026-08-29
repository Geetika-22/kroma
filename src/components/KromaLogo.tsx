import { KromaMark } from "@/components/KromaMark";

export function KromaLogo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <KromaMark className="w-10 h-10 shrink-0 drop-shadow-[0_8px_18px_rgba(139,92,246,0.45)]" />
      <div className="flex flex-col leading-none">
        <span className="text-[1.35rem] font-semibold tracking-[0.14em] kroma-gradient-text">
          KROMA
        </span>
        <span className="mt-1.5 text-[8px] text-violet-300/55 uppercase tracking-[0.32em] font-medium">
          Powered by AI editing
        </span>
      </div>
    </div>
  );
}
