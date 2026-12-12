import React from "react";

/**
 * QuarterRing spinner adapted for EduConnect (plain JSX, zero extra dependencies).
 * Keeps the default export name `WifiLoader` so every page imports it seamlessly.
 */
export function QuarterRing({ className = "h-10 w-10 text-blue-600", style, ...props }) {
  return (
    <>
      <style>{`
        @keyframes loading-ui-quarter-ring-rotation {
          0% {
            transform: rotate(0deg);
          }

          100% {
            transform: rotate(360deg);
          }
        }
      `}</style>
      <span
        role="status"
        className={`inline-block rounded-full border-t-[3px] border-r-[3px] border-t-current border-r-transparent ${className}`}
        style={{
          animation:
            "loading-ui-quarter-ring-rotation var(--duration, 1s) linear infinite",
          ...style,
        }}
        {...props}
      >
        <span className="sr-only">Loading</span>
      </span>
    </>
  );
}

export default function WifiLoader({ text = "Loading", className = "" }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={text}
      className={`flex flex-col items-center justify-center gap-3.5 py-10 ${className}`}
    >
      <QuarterRing className="h-10 w-10 text-blue-600" />

      {text && (
        <p className="text-sm font-semibold tracking-tight text-slate-600">
          {text}...
        </p>
      )}
    </div>
  );
}