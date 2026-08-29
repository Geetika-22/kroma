/** Shared ribbon-K mark — used in nav and favicon so they match. */
export function KromaMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="kmA" x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="40%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#6d28d9" />
        </linearGradient>
        <linearGradient id="kmB" x1="0%" y1="80%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4c1d95" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#e9d5ff" />
        </linearGradient>
      </defs>
      {/* Vertical stem of K */}
      <path
        fill="url(#kmA)"
        d="M14 8c4 0 8 1.2 9.5 4.5 2 4.5 1.2 28.5-0.4 35.2C22 51 19 56 14 56c-3.2 0-6-2-6-6.5V14.5C8 10 10.5 8 14 8z"
      />
      {/* Upper arm */}
      <path
        fill="url(#kmB)"
        d="M24 22c6-8 14-13 24-14 3 6 2 13-3 18-5 5-12 7-19 7 0-4-1-8-2-11z"
      />
      {/* Lower arm */}
      <path
        fill="url(#kmA)"
        d="M23 33c8 1 16 4 22 12 4 5 6 11 4 15-8-1-16-5-22-12-4-5-6-10-4-15z"
      />
    </svg>
  );
}
