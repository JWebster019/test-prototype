// Decorative circles from the title slide: a crimson disc, a coral ring and a coral dot.
export function Circles({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 420 420"
      className={`pointer-events-none select-none ${className}`}
    >
      <circle cx="270" cy="150" r="150" fill="#9b2335" />
      <circle cx="170" cy="260" r="135" fill="none" stroke="#c9472f" strokeWidth="2.5" />
      <circle cx="285" cy="300" r="32" fill="#c9472f" />
    </svg>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="eyebrow">{children}</p>;
}
