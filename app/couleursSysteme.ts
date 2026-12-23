// Couleurs du système (Material You, Android 12 et plus) : l'accent de l'app (boutons, liens, pastilles, icônes actives) peut
// reprendre la couleur du fond d'écran. Réglage « Couleurs du système » (Paramètres avancés, bêta), désactivé par défaut.
// Source : `getMaterialColors` de @expo/ui (module natif : une app construite sans lui garde simplement le bleu de l'app),
// à partir de la couleur de thème du téléphone lue par le module local `systeme-android` : sur un Samsung, la palette
// « dynamique » d'Android est celle de One UI (un bleu fixe), pas la couleur choisie ; en partant de la couleur source
// (réglages Android, sinon fond d'écran) on retrouve la palette Material You attendue. Voir docs/standardisation.md.
import { requireOptionalNativeModule } from 'expo-modules-core';

type Palette = { accent: string; texteSurAccent: string; pillCenter?: string; iconGareBg?: string };

const natif = requireOptionalNativeModule<{ couleurSysteme: () => string | null }>('SystemeAndroid');
function graine(): string | null { try { return natif?.couleurSysteme() ?? null; } catch { return null; } }

let module: { isDynamicColorAvailable: boolean; getMaterialColors: (o?: { scheme?: 'light' | 'dark'; seedColor?: string }) => Record<string, string> } | null | undefined;
function charger() {
  if (module === undefined) {
    try { module = require('@expo/ui/jetpack-compose'); } catch { module = null; }
  }
  return module;
}

// Disponible : module natif présent ET Android 12 ou plus (sinon la bibliothèque ne rend que la palette de base).
export const couleursSystemeDisponibles = (): boolean => { const m = charger(); return !!m && (m.isDynamicColorAvailable || !!graine()); };

const hex6 = (c: string) => c.slice(0, 7);   // « #RRGGBBAA » → « #RRGGBB » : le reste de l'app ajoute parfois sa propre transparence
const cache: Record<string, Palette | null> = {};
export function viderPaletteSysteme() { for (const k of Object.keys(cache)) delete cache[k]; }

export function paletteSysteme(sombre: boolean, oled: boolean): Palette | null {
  const m = charger();
  if (!m) return null;
  const couleur = graine();
  if (!couleur && !m.isDynamicColorAvailable) return null;
  const cle = `${sombre ? 's' : 'c'}${oled ? 'o' : ''}`;
  if (cle in cache) return cache[cle];
  try {
    const p = m.getMaterialColors({ scheme: sombre ? 'dark' : 'light', ...(couleur ? { seedColor: couleur } : {}) });
    // L'OLED garde ses fonds noirs : seuls l'accent et le texte dessus changent.
    cache[cle] = {
      accent: hex6(p.primary), texteSurAccent: hex6(p.onPrimary),
      ...(oled ? {} : { pillCenter: hex6(p.primaryContainer), iconGareBg: hex6(p.primaryContainer) }),
    };
  } catch { cache[cle] = null; }
  return cache[cle];
}
