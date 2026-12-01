import React, { createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

const base = {
  sign: '#FFE14D',
  signInk: '#151507',
  alert: '#FF6B5E',
  user: '#4DA3FF',
};

export const palettes = {
  escuro: {
    ...base,
    bg: '#0B0D0C',
    surface: '#161A19',
    surface2: '#1F2422',
    line: '#2A302E',
    text: '#ECEFEA',
    muted: '#8F9893',
    glow: '#9BFF5A',
    glowText: '#9BFF5A',
    glowSoft: 'rgba(155,255,90,0.10)',
    glowShadow: 'rgba(155,255,90,0.35)',
    busy: '#3B4240',
    asphalt: '#121615',
    scrim: 'rgba(0,0,0,0.55)',
    mapBg: '#121614',
  },
  claro: {
    ...base,
    sign: '#FFD43B',
    bg: '#F3F5F1',
    surface: '#FFFFFF',
    surface2: '#EEF1EC',
    line: '#DCE1DA',
    text: '#131715',
    muted: '#5D6762',
    glow: '#46C21E',
    glowText: '#23800F',
    glowSoft: 'rgba(70,194,30,0.12)',
    glowShadow: 'rgba(70,194,30,0.35)',
    busy: '#C3CAC5',
    asphalt: '#E6EAE4',
    scrim: 'rgba(0,0,0,0.35)',
    mapBg: '#EEF0EC',
  },
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 22 };

const FONT_MAP = { 600: 'Sora_600SemiBold', 700: 'Sora_700Bold', 800: 'Sora_800ExtraBold' };

const ThemeContext = createContext(null);

export function ThemeProvider({ children, fontsOk, forcar }) {
  const system = useColorScheme();
  const [mode, setMode] = useState('sistema');
  const efetivo = forcar || mode;
  const isDark = efetivo === 'sistema' ? system !== 'light' : efetivo === 'escuro';

  const value = useMemo(() => {
    const c = isDark ? palettes.escuro : palettes.claro;
    const font = (w = 700) => (fontsOk ? { fontFamily: FONT_MAP[w] } : { fontWeight: String(w) });
    return { c, isDark, mode, setMode, font, radius, fontsOk };
  }, [isDark, mode, fontsOk]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme precisa estar dentro de <ThemeProvider>');
  return ctx;
}
