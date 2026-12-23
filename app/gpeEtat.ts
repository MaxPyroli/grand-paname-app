import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// État de l'easter egg des lignes du Grand Paris Express (voir TraficScreen et gpe.ts) : activé par un appui de trois
// secondes sur le métro 14. Il est partagé entre la liste Info trafic (lignes 15 à 18) et la carte (leurs tracés), et
// gardé d'un lancement à l'autre.
const CLE = '@gp_easter_gpe';
let actif = false;
const ecouteurs = new Set<() => void>();
const prevenir = () => ecouteurs.forEach(f => f());

AsyncStorage.getItem(CLE).then(v => { if (v === '1' && !actif) { actif = true; prevenir(); } }).catch(() => {});

export const lireGpe = () => actif;
export function definirGpe(valeur: boolean) {
  if (valeur === actif) return;
  actif = valeur;
  AsyncStorage.setItem(CLE, valeur ? '1' : '0').catch(() => {});
  prevenir();
}
export const basculerGpe = () => definirGpe(!actif);
export function ecouterGpe(f: () => void) { ecouteurs.add(f); return () => { ecouteurs.delete(f); }; }
export const useGpe = () => useSyncExternalStore(ecouterGpe, lireGpe);
