import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

// Toutes les tailles de police de l'app sont pensées pour un écran de
// téléphone (~360-430dp de large). Sur un écran bien plus grand — fenêtre
// Samsung DeX redimensionnée, tablette, pliable déplié — Android reporte
// une largeur "dp" proportionnellement énorme, et ce même texte devient
// minuscule à l'échelle de la fenêtre réelle (illisible à distance de
// bureau, même si la taille physique reste "correcte" au sens strict du dp).
//
// `useUIScale()` calcule un multiplicateur à appliquer aux `fontSize` :
// jamais < 1 (on ne rétrécit jamais en dessous de la taille téléphone,
// même sur un écran plus étroit que la base), et une échelle "modérée"
// au-delà (on ne grossit pas 1:1 avec la largeur, sinon le texte devient
// démesuré sur un écran 3x plus large — seulement une fraction de l'écart).
const BASE_WIDTH = 400;
const MAX_SCALE = 1.5;
const MODERATION = 0.4;

export function useUIScale(): number {
  const { width } = useWindowDimensions();
  return useMemo(() => {
    const raw = width / BASE_WIDTH;
    if (raw <= 1) return 1;
    return Math.min(1 + (raw - 1) * MODERATION, MAX_SCALE);
  }, [width]);
}

// Arrondi à l'entier le plus proche : une taille de police non-entière
// (ex: 14.3) peut produire un rendu flou sur certains moteurs Android.
export function rf(size: number, scale: number): number {
  return Math.round(size * scale);
}
