'use client';

import React from 'react';

export default function GlassBackground() {
  return (
    <div
      aria-hidden="true"
      className="glass-bg-layer pointer-events-none fixed inset-0 overflow-hidden -z-10"
    >
      {/* Hostel Building Fitted Background */}
      <img
        src="/images/hostel-building.webp"
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-[center_35%] scale-105 opacity-30 saturate-110"
      />

      {/* Deep Glassius Vignette & Scrim for crisp card/text contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(5, 10, 24, 0.72) 0%, rgba(5, 10, 24, 0.62) 45%, rgba(5, 10, 24, 0.86) 100%)',
        }}
      />

      {/* Subtle architectural mesh grid */}
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(96, 165, 250, 0.65) 1px, transparent 1px), radial-gradient(rgba(129, 140, 248, 0.45) 1px, transparent 1px)',
          backgroundSize: '42px 42px',
          backgroundPosition: '0 0, 21px 21px',
        }}
      />

      {/* Luminous Aurora Glassius Refraction Orbs */}
      <div className="animate-float-slow absolute -top-40 -left-24 w-[540px] h-[540px] rounded-full bg-gradient-to-br from-blue-500/25 via-cyan-400/15 to-transparent blur-[110px]" />
      <div className="animate-float-delayed absolute top-1/4 -right-28 w-[520px] h-[520px] rounded-full bg-gradient-to-bl from-indigo-500/25 via-purple-500/15 to-transparent blur-[120px]" />
      <div className="animate-float-slow absolute -bottom-36 left-1/3 w-[580px] h-[420px] rounded-full bg-gradient-to-tr from-teal-400/18 via-sky-500/15 to-transparent blur-[120px]" />
    </div>
  );
}
