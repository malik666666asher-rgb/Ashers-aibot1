import React from 'react';

interface LogoProps {
  size?: number;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ size = 32, className = '' }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="asher-orb-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#141B38" />
          <stop offset="100%" stopColor="#070A1A" />
        </linearGradient>
        <linearGradient id="asher-orb-neon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--theme-accent, #22D3EE)" />
          <stop offset="55%" stopColor="var(--theme-primary, #38BDF8)" />
          <stop offset="100%" stopColor="var(--theme-secondary, #8B5CF6)" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="17" fill="url(#asher-orb-bg)" />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="15.5"
        fill="none"
        stroke="url(#asher-orb-neon)"
        strokeOpacity="0.65"
        strokeWidth="1.8"
      />
      <path
        d="M16 45 L25.5 19 L34 45"
        fill="none"
        stroke="#F8FAFC"
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.8 36 L30.2 36"
        fill="none"
        stroke="#F8FAFC"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M47 23 C45.4 19.5 41.8 18.5 38.8 19.5 C35.2 20.7 34.2 24 35.8 26.8 C37.3 29.5 41.3 30.2 44.3 31.8 C47.8 33.7 48.8 37.5 46.8 41 C44.8 44.5 40.3 45.8 36.2 44 C34.7 43.3 33.4 42 32.7 40.5"
        fill="none"
        stroke="url(#asher-orb-neon)"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
    </svg>
  );
};
