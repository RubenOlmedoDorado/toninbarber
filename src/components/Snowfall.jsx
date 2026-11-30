import React, { useMemo } from 'react';

const Snowfall = ({ enabled = true }) => {
  const flakes = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const isGoldDust = i % 4 === 0;
        const size = isGoldDust ? 2 + (i % 3) : 3 + (i % 4);
        return {
          id: i,
          left: `${(i * 37 + 9) % 100}%`,
          size,
          duration: `${12 + (i % 8) * 1.9}s`,
          delay: `-${(i * 1.8) % 16}s`,
          drift: i % 2 === 0 ? '24px' : '-24px',
          opacity: isGoldDust ? 0.34 : 0.15 + (i % 4) * 0.05,
          isGoldDust,
          blur: size > 5 ? '1px' : '0px',
        };
      }),
    []
  );

  if (!enabled) return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-30 overflow-hidden select-none"
      aria-hidden="true"
    >
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="snowflake-particle absolute -top-4 rounded-full"
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            opacity: flake.opacity,
            filter: `blur(${flake.blur})`,
            backgroundColor: flake.isGoldDust ? '#ffc174' : '#e5e2e1',
            boxShadow: flake.isGoldDust
              ? '0 0 6px rgba(255, 193, 116, 0.7)'
              : '0 0 4px rgba(229, 226, 225, 0.4)',
            animationDuration: flake.duration,
            animationDelay: flake.delay,
            '--drift': flake.drift,
          }}
        />
      ))}
    </div>
  );
};

export default Snowfall;
