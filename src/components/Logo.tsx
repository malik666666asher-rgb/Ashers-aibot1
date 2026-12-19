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
        <linearGradient id="asher-ai-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#141920" />
          <stop offset="100%" stopColor="#090B0E" />
        </linearGradient>
        <linearGradient id="asher-ai-accent" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill="url(#asher-ai-bg)" />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="13.5"
        fill="none"
        stroke="#10A37F"
        strokeOpacity="0.32"
        strokeWidth="1.5"
      />
      <path
        d="M16.5 45 L25.5 19 L33.5 45"
        fill="none"
        stroke="#F3F4F6"
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 36 L30 36"
        fill="none"
        stroke="#F3F4F6"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M46.5 23 C45 19.5 41.5 18.5 38.5 19.5 C35 20.6 34 24 35.5 26.8 C37 29.5 41 30.2 44 31.8 C47.5 33.7 48.5 37.5 46.5 41 C44.5 44.5 40 45.8 36 44 C34.5 43.3 33.2 42 32.5 40.5"
        fill="none"
        stroke="url(#asher-ai-accent)"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
    </svg>
  );
};
