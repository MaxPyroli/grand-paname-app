import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { AppState, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { paletteSysteme, viderPaletteSysteme } from './couleursSysteme';

const light = {
  bg:         '#ffffff',
  bgFloat:    'rgba(255,255,255,0.92)',
  bgSubtle:   '#f1f2f6',
  bgCard:     '#ffffff',
  text:       '#25303b',
  textSub:    '#7f8c8d',
  textTab:    '#8E8E93',
  border:     '#f0f2f5',
  borderCard: 'rgba(210,218,230,0.8)',
  dragBar:    '#d0d5dc',
  pillActive: '#EBEBEB',
  pillCenter: '#DDEEFF',
  accent:     '#3498db',
  texteSurAccent: '#ffffff',   // texte posé sur l'accent (boutons pleins)
  btnBg:      '#f1f2f6',
  iconGareBg: '#e3f2fd',
};

const dark = {
  bg:         '#010e26',
  bgFloat:    'rgba(1,14,38,0.97)',
  bgSubtle:   '#07213f',
  bgCard:     '#031a3a',
  text:       '#ddeeff',
  textSub:    '#6e99cc',
  textTab:    '#4d7ab0',
  border:     '#0d2e58',
  borderCard: 'rgba(20,60,120,0.45)',
  dragBar:    '#164070',
  pillActive: '#07213f',
  pillCenter: '#0a2d64',
  accent:     '#5ab3f5',
  texteSurAccent: '#000000',
  btnBg:      '#07213f',
  iconGareBg: '#0a2d64',
};

// Mode sombre OLED : fonds en noir pur pour économiser la batterie sur les
// écrans OLED (les pixels noirs sont éteints). Texte/accent/bordures repris
// du thème sombre classique pour garder la même lisibilité.
const oled = {
  ...dark,
  bg:         '#000000',
  bgFloat:    'rgba(0,0,0,0.97)',
  bgSubtle:   '#050505',
  bgCard:     '#000000',
  border:     '#141414',
  borderCard: 'rgba(255,255,255,0.08)',
  dragBar:    '#1c1c1c',
  pillActive: '#0a0a0a',
  pillCenter: '#0a0a0a',
  btnBg:      '#0a0a0a',
  iconGareBg: '#0a0a0a',
};

export const C = { light, dark, oled };

export type ThemeColors = typeof C.light;
export type ThemePref = 'auto' | 'light' | 'dark';

export const ThemeContext = createContext<{
  pref: ThemePref;
  setPref: (p: ThemePref) => void;
  isDark: boolean;
  oled: boolean;
  setOled: (v: boolean) => void;
  // Accent tiré du fond d'écran (Android 12+), réglage bêta des Paramètres avancés ; `versionPalette` change quand il faut relire la palette.
  couleursSysteme: boolean;
  setCouleursSysteme: (v: boolean) => void;
  versionPalette: number;
}>({ pref: 'auto', setPref: () => {}, isDark: false, oled: false, setOled: () => {}, couleursSysteme: false, setCouleursSysteme: () => {}, versionPalette: 0 });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>('auto');
  const [oled, setOledState] = useState(false);
  const [couleursSysteme, setCouleursSystemeState] = useState(false);
  const [versionPalette, setVersionPalette] = useState(0);
  const system = useColorScheme();
  const isDark = pref === 'dark' || (pref === 'auto' && system === 'dark');

  useEffect(() => {
    AsyncStorage.getItem('@gp_theme_pref').then(v => {
      if (v === 'light' || v === 'dark' || v === 'auto') setPrefState(v as ThemePref);
    }).catch(() => {});
    AsyncStorage.getItem('@gp_theme_oled').then(v => { if (v === '1') setOledState(true); }).catch(() => {});
    AsyncStorage.getItem('@gp_couleurs_systeme').then(v => { if (v === '1') setCouleursSystemeState(true); }).catch(() => {});
    // Fond d'écran changé pendant que l'app était en arrière-plan : la palette est relue au retour.
    const abonnement = AppState.addEventListener('change', etat => { if (etat === 'active') { viderPaletteSysteme(); setVersionPalette(n => n + 1); } });
    return () => abonnement.remove();
  }, []);

  const setPref = useCallback((p: ThemePref) => {
    setPrefState(p);
    AsyncStorage.setItem('@gp_theme_pref', p).catch(() => {});
  }, []);

  const setOled = useCallback((v: boolean) => {
    setOledState(v);
    AsyncStorage.setItem('@gp_theme_oled', v ? '1' : '0').catch(() => {});
  }, []);

  const setCouleursSysteme = useCallback((v: boolean) => {
    setCouleursSystemeState(v);
    AsyncStorage.setItem('@gp_couleurs_systeme', v ? '1' : '0').catch(() => {});
  }, []);

  return React.createElement(ThemeContext.Provider, { value: { pref, setPref, isDark, oled, setOled, couleursSysteme, setCouleursSysteme, versionPalette } }, children);
}

export function useColors(): ThemeColors {
  const { isDark, oled, couleursSysteme, versionPalette } = useContext(ThemeContext);
  const base = !isDark ? C.light : oled ? C.oled : C.dark;
  // Avec « Couleurs du système » : l'accent (et ce qui en dépend) vient du fond d'écran ; sinon, ou si indisponible, le bleu de l'app.
  return useMemo(() => {
    const p = couleursSysteme ? paletteSysteme(isDark, oled) : null;
    return p ? { ...base, ...p } : base;
  }, [base, couleursSysteme, isDark, oled, versionPalette]);
}
