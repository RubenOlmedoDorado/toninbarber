import React from 'react';

export const SnowflakeSvg = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
    <path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M4.5 9.5L7 12l-2.5 2.5M19.5 9.5L17 12l2.5 2.5" />
  </svg>
);

export const GoldSparkle = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 1.5L14.2 9.2L22 11.5L14.2 13.8L12 21.5L9.8 13.8L2 11.5L9.8 9.2L12 1.5Z" />
  </svg>
);

export const SantaHatMini = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    {/* Deep crimson hat matching barber accent (#bb0112) */}
    <path
      d="M5 24C8 12.5 16 6.5 26.5 10C28.8 10.8 30.5 12.8 31 15C27.5 14.4 24 15.6 21.8 18.5C19 22 15.5 23.6 5 24Z"
      fill="#bb0112"
      stroke="#ffc174"
      strokeWidth="1.1"
    />
    {/* Subtle warm gold highlight */}
    <path
      d="M12 18C15 13.5 20 11.4 25.2 12"
      stroke="#ffc174"
      strokeOpacity="0.45"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    {/* Warm cream cuff */}
    <rect
      x="3.5"
      y="22.5"
      width="20"
      height="5.2"
      rx="2.6"
      fill="#e5e2e1"
      stroke="#ffc174"
      strokeWidth="0.95"
    />
    {/* Pom-pom */}
    <circle
      cx="30.6"
      cy="15.8"
      r="3.1"
      fill="#ffddb8"
      stroke="#ffc174"
      strokeWidth="0.9"
    />
  </svg>
);

export const HollyCorner = ({ className = 'w-14 h-14' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M32 30C24 22 14 22 6 28C11 31 12 36 8 41C16 40 24 37 32 30Z"
      fill="#2a2a2a"
      stroke="#ffc174"
      strokeOpacity="0.55"
      strokeWidth="1.2"
    />
    <path
      d="M32 30C34 20 42 12 52 8C50 14 53 19 59 20C52 26 43 30 32 30Z"
      fill="#2a2a2a"
      stroke="#ffc174"
      strokeOpacity="0.55"
      strokeWidth="1.2"
    />
    <path
      d="M31 30C38 35 46 37 55 34C50 39 50 44 53 49C44 47 36 41 31 30Z"
      fill="#1c1b1b"
      stroke="#f59e0b"
      strokeOpacity="0.45"
      strokeWidth="1.1"
    />
    <path d="M12 31L29 30" stroke="#ffc174" strokeOpacity="0.35" strokeWidth="0.9" />
    <path d="M49 14L33 29" stroke="#ffc174" strokeOpacity="0.35" strokeWidth="0.9" />
    <path d="M48 42L33 32" stroke="#f59e0b" strokeOpacity="0.35" strokeWidth="0.9" />
    <circle cx="31" cy="29.5" r="3.4" fill="#bb0112" stroke="#ffc174" strokeWidth="0.8" />
    <circle cx="35.5" cy="33" r="2.8" fill="#bb0112" stroke="#ffc174" strokeWidth="0.8" />
    <circle cx="28" cy="34.5" r="2.6" fill="#93000a" stroke="#ffc174" strokeWidth="0.7" />
    <circle cx="30" cy="28.3" r="0.9" fill="#ffddb8" opacity="0.8" />
  </svg>
);

export const HeaderGarland = () => {
  const bulbs = [
    { x: 5, color: '#ffc174', delay: '0s' },
    { x: 14, color: '#bb0112', delay: '0.7s' },
    { x: 24, color: '#f59e0b', delay: '1.4s' },
    { x: 34, color: '#ffddb8', delay: '0.3s' },
    { x: 45, color: '#ffc174', delay: '1.8s' },
    { x: 55, color: '#bb0112', delay: '1.0s' },
    { x: 66, color: '#f59e0b', delay: '0.2s' },
    { x: 76, color: '#ffddb8', delay: '1.5s' },
    { x: 86, color: '#ffc174', delay: '0.8s' },
    { x: 95, color: '#bb0112', delay: '1.2s' },
  ];

  return (
    <div
      className="pointer-events-none absolute top-0 left-0 right-0 h-[18px] overflow-hidden opacity-80 z-20"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1000 18"
        preserveAspectRatio="none"
        className="w-full h-full"
      >
        <path
          d="M0 1 Q 50 13, 100 1 T 200 1 T 300 1 T 400 1 T 500 1 T 600 1 T 700 1 T 800 1 T 900 1 T 1000 1"
          fill="none"
          stroke="#534434"
          strokeWidth="1.2"
          strokeOpacity="0.65"
        />
      </svg>
      {bulbs.map((bulb, i) => (
        <span
          key={i}
          className="absolute top-[7px] w-1.5 h-1.5 rounded-full animate-twinkle"
          style={{
            left: `${bulb.x}%`,
            backgroundColor: bulb.color,
            boxShadow: `0 0 8px 1px ${bulb.color}`,
            animationDelay: bulb.delay,
          }}
        />
      ))}
    </div>
  );
};

export const WinterDivider = ({ className = 'w-full max-w-xs mx-auto' }) => (
  <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-primary/35 to-primary/20" />
    <GoldSparkle className="w-2.5 h-2.5 text-primary/60 animate-twinkle" />
    <SnowflakeSvg className="w-3.5 h-3.5 text-primary/80 animate-spin-slow" />
    <GoldSparkle className="w-2.5 h-2.5 text-primary/60 animate-twinkle" />
    <div className="h-px flex-1 bg-gradient-to-l from-transparent via-primary/35 to-primary/20" />
  </div>
);
