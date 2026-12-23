import { useEffect, useRef } from 'react';
import { requireOptionalNativeModule } from 'expo-modules-core';

// Retour prédictif d'Android : pendant que l'utilisateur glisse depuis le bord de l'écran, l'écran du dessus suit le geste
// (`progres`, de 0 à 1), puis le retour est validé (`valide`) ou annulé (`annule`). Module natif local :
// modules/systeme-android. Une app construite sans lui, ou un Android plus ancien, n'a simplement pas d'aperçu : le
// bouton retour habituel (BackHandler dans App.tsx) fait toujours le travail.
export type EvenementRetour = { progres: number; bord: number };
export type GestionnaireRetour = { progres: (e: EvenementRetour) => void; annule: () => void; valide: () => void };

type ModuleRetour = { definirActif: (actif: boolean) => boolean; addListener: (nom: string, f: (e: any) => void) => unknown };
const natif = requireOptionalNativeModule<ModuleRetour>('SystemeAndroid');

// Les écrans qui se superposent (signalement par-dessus les Paramètres) s'empilent : seul celui du dessus suit le geste.
const pile: { id: number; g: GestionnaireRetour }[] = [];
let compteur = 0;
let abonne = false;
const haut = () => pile[pile.length - 1]?.g;

function abonner() {
  if (abonne || !natif) return;
  abonne = true;
  natif.addListener('onProgres', (e: EvenementRetour) => haut()?.progres(e));
  natif.addListener('onDebut', (e: EvenementRetour) => haut()?.progres(e));
  natif.addListener('onAnnule', () => haut()?.annule());
  natif.addListener('onValide', () => haut()?.valide());
}

export const retourPredictifDisponible = !!natif;

export function useRetourPredictif(actif: boolean, gestionnaire: GestionnaireRetour) {
  const courant = useRef(gestionnaire);
  courant.current = gestionnaire;   // toujours la dernière version, sans réinscrire à chaque rendu
  useEffect(() => {
    if (!actif || !natif) return;
    abonner();
    const id = ++compteur;
    pile.push({ id, g: { progres: e => courant.current.progres(e), annule: () => courant.current.annule(), valide: () => courant.current.valide() } });
    natif.definirActif(true);
    return () => {
      const i = pile.findIndex(x => x.id === id);
      if (i >= 0) pile.splice(i, 1);
      natif.definirActif(pile.length > 0);
    };
  }, [actif]);
}
