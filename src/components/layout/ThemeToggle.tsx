'use client';

import React, { useEffect, useState } from 'react';
import { Moon, Sun, Sparkles } from 'lucide-react';

export type GlassThemeMode = 'midnight' | 'crystal';

export function applyGlassTheme(mode: GlassThemeMode) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-glass', mode);
  try {
    localStorage.setItem('abh_glass_theme', mode);
  } catch {}
}

export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [mode, setMode] = useState<GlassThemeMode>('midnight');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('abh_glass_theme') as GlassThemeMode | null;
      if (saved === 'crystal' || saved === 'midnight') {
        setMode(saved);
        document.documentElement.setAttribute('data-glass', saved);
      } else {
        document.documentElement.setAttribute('data-glass', 'midnight');
      }
    } catch {}
  }, []);

  const toggleMode = () => {
    const next: GlassThemeMode = mode === 'midnight' ? 'crystal' : 'midnight';
    setMode(next);
    applyGlassTheme(next);
  };

  return (
    <button
      type="button"
      onClick={toggleMode}
      title={mode === 'midnight' ? 'Switch to Crystal Frost Glass' : 'Switch to Midnight Aurora Glass'}
      className="glass-pill inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold"
    >
      {mode === 'midnight' ? (
        <>
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          {!compact && <span className="hidden sm:inline">Midnight Glass</span>}
        </>
      ) : (
        <>
          <Sun className="w-3.5 h-3.5 text-amber-500" />
          {!compact && <span className="hidden sm:inline">Crystal Glass</span>}
        </>
      )}
    </button>
  );
}
