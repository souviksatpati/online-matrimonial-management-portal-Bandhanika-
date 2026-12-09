import React, { useEffect, useState } from 'react';

export type HeartLoaderVariant = 'page' | 'section' | 'inline' | 'overlay';

interface HeartLoaderProps {
  variant?: HeartLoaderVariant;
  label?: string;
  delayMs?: number;
  minVisibleMs?: number;
  className?: string;
}

/**
 * Reusable Bandhanika heart-trail SVG loader (crimson & gold, < 4 KB, pure SVG/CSS).
 * Delays appearance by 200ms (except inline) to avoid flicker, and respects prefers-reduced-motion.
 */
export const HeartLoader: React.FC<HeartLoaderProps> = ({
  variant = 'section',
  label = 'Loading...',
  delayMs,
  minVisibleMs = 400,
  className = '',
}) => {
  const effectiveDelay = delayMs ?? (variant === 'inline' ? 0 : 200);
  const [shown, setShown] = useState(effectiveDelay === 0);

  useEffect(() => {
    if (effectiveDelay === 0) {
      setShown(true);
      return;
    }
    const timer = window.setTimeout(() => setShown(true), effectiveDelay);
    return () => window.clearTimeout(timer);
  }, [effectiveDelay, minVisibleMs]);

  if (!shown) {
    return null;
  }

  const sizePx = variant === 'inline' ? 16 : variant === 'page' ? 56 : 42;
  const strokeW = variant === 'inline' ? 2.4 : 2.2;

  const svg = (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="bandhanika-heart-svg shrink-0"
    >
      <defs>
        <linearGradient id="bandhanikaHeartGrad" x1="6" y1="8" x2="42" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C81E3D" />
          <stop offset="65%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#D4AF37" />
        </linearGradient>
      </defs>
      {/* Subtle track */}
      <path
        d="M24 40.5C24 40.5 7 30.2 7 18.2C7 12.6 11.4 8.5 16.6 8.5C19.8 8.5 22.6 10.1 24 12.5C25.4 10.1 28.2 8.5 31.4 8.5C36.6 8.5 41 12.6 41 18.2C41 30.2 24 40.5 24 40.5Z"
        stroke="#F3E8E2"
        strokeWidth={strokeW}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Animated glowing trail */}
      <path
        d="M24 40.5C24 40.5 7 30.2 7 18.2C7 12.6 11.4 8.5 16.6 8.5C19.8 8.5 22.6 10.1 24 12.5C25.4 10.1 28.2 8.5 31.4 8.5C36.6 8.5 41 12.6 41 18.2C41 30.2 24 40.5 24 40.5Z"
        stroke="url(#bandhanikaHeartGrad)"
        strokeWidth={strokeW + 0.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="bandhanika-heart-trail"
      />
    </svg>
  );

  const styles = (
    <style>{`
      .bandhanika-heart-trail {
        stroke-dasharray: 42 78;
        stroke-dashoffset: 120;
        animation: bandhanikaHeartTrail 1.35s linear infinite;
        filter: drop-shadow(0 0 3px rgba(200, 30, 61, 0.35));
      }
      @keyframes bandhanikaHeartTrail {
        0% { stroke-dashoffset: 120; }
        100% { stroke-dashoffset: 0; }
      }
      @media (prefers-reduced-motion: reduce) {
        .bandhanika-heart-trail {
          stroke-dasharray: none;
          stroke-dashoffset: 0;
          animation: bandhanikaHeartPulse 1.8s ease-in-out infinite;
        }
        @keyframes bandhanikaHeartPulse {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 1; }
        }
      }
    `}</style>
  );

  if (variant === 'inline') {
    return (
      <span
        role="status"
        aria-live="polite"
        aria-label={label}
        className={`inline-flex items-center gap-1.5 ${className}`}
      >
        {styles}
        {svg}
        {label && <span className="text-xs font-semibold">{label}</span>}
      </span>
    );
  }

  if (variant === 'overlay') {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={label}
        className={`fixed inset-0 z-50 bg-[#FFFDF9]/80 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-6 ${className}`}
      >
        {styles}
        {svg}
        {label && <p className="text-sm font-bold text-slate-800 text-center">{label}</p>}
      </div>
    );
  }

  if (variant === 'page') {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={label}
        className={`min-h-[45vh] flex flex-col items-center justify-center gap-3 p-8 text-center ${className}`}
      >
        {styles}
        {svg}
        {label && <p className="text-sm font-bold text-slate-700">{label}</p>}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={`py-10 flex flex-col items-center justify-center gap-2.5 text-center ${className}`}
    >
      {styles}
      {svg}
      {label && <p className="text-xs font-semibold text-slate-600">{label}</p>}
    </div>
  );
};
