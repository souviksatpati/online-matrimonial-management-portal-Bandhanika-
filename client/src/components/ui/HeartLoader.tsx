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

  const sizePx = variant === 'inline' ? 20 : variant === 'section' ? 88 : 128;
  const strokeW = variant === 'inline' ? 2.6 : 2.5;
  const isLarge = variant === 'page' || variant === 'overlay';

  const svg = (
    <div className="relative inline-flex items-center justify-center">
      {variant !== 'inline' && (
        <span
          aria-hidden="true"
          className="bandhanika-heart-ring absolute rounded-full pointer-events-none"
          style={{
            width: isLarge ? 140 : 96,
            height: isLarge ? 140 : 96,
          }}
        />
      )}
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
            <stop offset="55%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#D4AF37" />
          </linearGradient>
          <linearGradient id="bandhanikaHeartGold" x1="42" y1="8" x2="6" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#D4AF37" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        {/* Soft inner fill pulse */}
        <path
          d="M24 40.5C24 40.5 7 30.2 7 18.2C7 12.6 11.4 8.5 16.6 8.5C19.8 8.5 22.6 10.1 24 12.5C25.4 10.1 28.2 8.5 31.4 8.5C36.6 8.5 41 12.6 41 18.2C41 30.2 24 40.5 24 40.5Z"
          fill="#C81E3D"
          className="bandhanika-heart-fill"
        />
        {/* Subtle track */}
        <path
          d="M24 40.5C24 40.5 7 30.2 7 18.2C7 12.6 11.4 8.5 16.6 8.5C19.8 8.5 22.6 10.1 24 12.5C25.4 10.1 28.2 8.5 31.4 8.5C36.6 8.5 41 12.6 41 18.2C41 30.2 24 40.5 24 40.5Z"
          stroke="#F3E8E2"
          strokeWidth={strokeW}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Secondary gold shimmer trail */}
        <path
          d="M24 40.5C24 40.5 7 30.2 7 18.2C7 12.6 11.4 8.5 16.6 8.5C19.8 8.5 22.6 10.1 24 12.5C25.4 10.1 28.2 8.5 31.4 8.5C36.6 8.5 41 12.6 41 18.2C41 30.2 24 40.5 24 40.5Z"
          stroke="url(#bandhanikaHeartGold)"
          strokeWidth={strokeW}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="bandhanika-heart-trail-gold"
        />
        {/* Primary glowing crimson-gold trail */}
        <path
          d="M24 40.5C24 40.5 7 30.2 7 18.2C7 12.6 11.4 8.5 16.6 8.5C19.8 8.5 22.6 10.1 24 12.5C25.4 10.1 28.2 8.5 31.4 8.5C36.6 8.5 41 12.6 41 18.2C41 30.2 24 40.5 24 40.5Z"
          stroke="url(#bandhanikaHeartGrad)"
          strokeWidth={strokeW + 0.7}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="bandhanika-heart-trail"
        />
      </svg>
    </div>
  );

  const styles = (
    <style>{`
      .bandhanika-heart-svg {
        animation: bandhanikaHeartbeat 1.25s ease-in-out infinite;
      }
      .bandhanika-heart-fill {
        animation: bandhanikaFillPulse 1.25s ease-in-out infinite;
      }
      .bandhanika-heart-trail {
        stroke-dasharray: 46 74;
        stroke-dashoffset: 120;
        animation: bandhanikaHeartTrail 1.15s linear infinite;
        filter: drop-shadow(0 0 6px rgba(200, 30, 61, 0.55));
      }
      .bandhanika-heart-trail-gold {
        stroke-dasharray: 28 92;
        stroke-dashoffset: 60;
        animation: bandhanikaHeartTrailGold 1.45s linear infinite reverse;
        opacity: 0.85;
      }
      .bandhanika-heart-ring {
        border: 2px solid rgba(200, 30, 61, 0.28);
        animation: bandhanikaRipple 1.6s ease-out infinite;
      }
      @keyframes bandhanikaHeartbeat {
        0%, 100% { transform: scale(1); }
        35% { transform: scale(1.09); }
        65% { transform: scale(0.98); }
      }
      @keyframes bandhanikaFillPulse {
        0%, 100% { fill-opacity: 0.06; }
        35% { fill-opacity: 0.16; }
      }
      @keyframes bandhanikaHeartTrail {
        0% { stroke-dashoffset: 120; }
        100% { stroke-dashoffset: 0; }
      }
      @keyframes bandhanikaHeartTrailGold {
        0% { stroke-dashoffset: 120; }
        100% { stroke-dashoffset: 0; }
      }
      @keyframes bandhanikaRipple {
        0% { transform: scale(0.72); opacity: 0.75; }
        100% { transform: scale(1.38); opacity: 0; }
      }
      @media (prefers-reduced-motion: reduce) {
        .bandhanika-heart-svg,
        .bandhanika-heart-ring {
          animation: none;
        }
        .bandhanika-heart-trail,
        .bandhanika-heart-trail-gold {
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
        className={`inline-flex items-center justify-center ${className}`}
      >
        {styles}
        {svg}
      </span>
    );
  }

  if (variant === 'overlay') {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={label}
        className={`fixed inset-0 z-50 bg-[#FFFDF9] flex items-center justify-center p-6 ${className}`}
      >
        {styles}
        {svg}
      </div>
    );
  }

  if (variant === 'page') {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={label}
        className={`min-h-[45vh] flex items-center justify-center p-8 ${className}`}
      >
        {styles}
        {svg}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={`py-10 flex items-center justify-center ${className}`}
    >
      {styles}
      {svg}
    </div>
  );
};
