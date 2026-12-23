import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, Animated, Easing, InteractionManager, TouchableOpacity, StyleSheet, Keyboard, Dimensions, Platform } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useColors, ThemeContext } from './theme';
import { Icon, IconInfoTraficCouleur } from './Icon';
import { PanelLayout, PANEL_CONTENT_TOP_PAD } from './PanelLayout';
import { PanelHeader, PanelIconAction, PanelPillAction } from './PanelHeader';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useGpe, basculerGpe } from './gpeEtat';
import { useRetourPredictif } from './retourPredictif';
import { Bouton } from './controles';
import TraficDetail from './TraficDetail';
import { refCible } from './tutoCibles';
import type { AlerteRecue } from './notifications';
import RechercheBus, { BoutonRechercheBus } from './RechercheBus';
import AlertesTrafic, { EtatAlertes } from './AlertesTrafic';
import { lireLignesSuivies, enregistrerLignesSuivies, lireBusSuivis, enregistrerBusSuivis, BusSuivi, ecouterLignesSuivies, memoriserCatalogue } from './notifications';
import { ListeFondue } from './ListeFondue';
import { PanelEmptyState } from './PanelEmptyState';
import { MODE_ICONS } from './modeIcons';
import { chargerTrafic, chargerLigneBus, etatDesBus, oublierPerturbations, prechargerDetailLigne, SECTIONS_TRAFIC, LigneTrafic, EtatTrafic } from './traficApi';
import { symboleLigne } from './symbolesLignes';
import { FONDU_BAS } from './Fade';

// Tiroir « Info trafic » — version simple (étape 1 du plan de la 3.4.0) : l'état de chaque ligne
// lourde en un coup d'œil. Pas encore de détail au toucher ni de recherche de bus.
const COULEUR_ETAT: Record<EtatTrafic, string | null> = { normal: null, info: '#3C91DC', travaux: null, perturbe: '#F39C12', interrompu: '#E5493E' };

// Point d'état : rond de couleur ; les travaux en cours ont un rond NOIR à centre JAUNE (comme la signalisation de chantier).
// `fond` = couleur du fond derrière, pour détacher le point du symbole ; sans `fond` (légende), pas de liseré.
function PointEtat({ etat, fond, taille }: { etat: EtatTrafic; fond?: string; taille: number }) {
  const liseré = fond ? { borderWidth: 2, borderColor: fond } : null;
  if (etat === 'travaux') {
    return (
      <View style={[{ width: taille, height: taille, borderRadius: taille / 2, backgroundColor: '#1A1A1A', alignItems: 'center', justifyContent: 'center' }, liseré]}>
        <View style={{ width: taille * 0.46, height: taille * 0.46, borderRadius: taille * 0.23, backgroundColor: '#FFC400' }} />
      </View>
    );
  }
  const couleur = COULEUR_ETAT[etat];
  if (!couleur) return null;
  return <View style={[{ width: taille, height: taille, borderRadius: taille / 2, backgroundColor: couleur }, liseré]} />;
}

// Symbole officiel de la ligne ; à défaut (ligne inconnue), pastille aux couleurs de la ligne.
// `onPress` ouvre le détail de la ligne ; `onAppui` sert au geste secret (voir plus bas).
function Pastille({ ligne, fond, sombre, onPress, onAppui }: { ligne: LigneTrafic; fond: string; sombre: boolean; onPress?: () => void; onAppui?: (code: string, pose: boolean) => void }) {
  const symbole = symboleLigne(ligne.mode, ligne.code, sombre);
  const contenu = (
    <View
      style={[styles.pastilleCase, ligne.mode === 'BUS' && styles.pastilleCaseBus]}
      {...(onAppui && ligne.mode === 'METRO' && DOIGTS_GPE.includes(ligne.code) ? {
        onTouchStart: () => onAppui(ligne.code, true),
        onTouchEnd: () => onAppui(ligne.code, false),
        onTouchCancel: () => onAppui(ligne.code, false),
      } : null)}
    >
      {symbole ? (
        <ExpoImage source={{ uri: symbole }} style={styles.symbole} contentFit="contain" />
      ) : (
        <View style={[styles.pastille, { backgroundColor: '#' + ligne.color }]}>
          <Text style={[styles.pastilleTexte, { color: '#' + ligne.textColor }]} numberOfLines={1}>{ligne.code}</Text>
        </View>
      )}
      {ligne.etat !== 'normal' && <View style={styles.pastillePoint}><PointEtat etat={ligne.etat} fond={fond} taille={ligne.etat === 'travaux' ? 16 : 14} /></View>}
    </View>
  );
  // Le 14 reste devant les lignes de l'easter egg qui sortent de derrière lui.
  const devant = ligne.mode === 'METRO' && ligne.code === '14' ? { zIndex: 2 } : null;
  return onPress ? <TouchableOpacity activeOpacity={0.6} onPress={onPress} onPressIn={() => { if (!ligne.id.startsWith('gpe-')) prechargerDetailLigne(ligne.id); }} style={devant}>{contenu}</TouchableOpacity> : <View style={devant}>{contenu}</View>;
}

// « Métro 7 bis », « RER A », « Transilien J », « Tram T3a », « Câble C1 ».
function libelleLigne(l: LigneTrafic): string {
  switch (l.mode) {
    case 'METRO': return 'Métro ' + l.code.replace(/^(\d+)B$/i, '$1 bis');
    case 'RER': return 'RER ' + l.code;
    case 'TRAIN': return 'Transilien ' + l.code;
    case 'TRAM': return 'Tram ' + l.code;
    case 'BUS': return 'Bus ' + l.code;
    default: return 'Câble ' + l.code;
  }
}
const LIBELLE_ETAT: Record<EtatTrafic, string> = { normal: 'Trafic normal', info: 'Information', travaux: 'Travaux en cours', perturbe: 'Trafic perturbé', interrompu: 'Trafic interrompu' };

// Easter egg : un appui de 3 secondes sur le symbole du métro 14 fait apparaître (ou disparaître)
// les lignes 15 à 18 du Grand Paris Express parmi les lignes de métro. Pas encore en service : elles se présentent comme les
// autres, avec une information sur leurs ouvertures prévues (voir `gpe.ts`).
const DOIGTS_GPE = ['14'];
const LIGNES_GPE: LigneTrafic[] = ['15', '16', '17', '18'].map(code => ({
  id: 'gpe-' + code, code, color: '888888', textColor: 'FFFFFF', mode: 'METRO', etat: 'info', nbPerturbations: 1,
}));

// Les lignes de l'easter egg sortent de derrière le métro 14 : chacune part de la case du 14 (décalage `dx`, `dy`
// en pixels), glisse jusqu'à sa place et apparaît en route, l'une après l'autre. Le 14 a un `zIndex` plus haut.
function Apparition({ rang, dx, dy, children }: { rang: number; dx: number; dy: number; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 550, delay: 200 + rang * 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v, rang]);
  return (
    <Animated.View style={{
      zIndex: 1,
      opacity: v.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 1] }),
      transform: [
        { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [dx, 0] }) },
        { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [dy, 0] }) },
        { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) },
      ],
    }}>{children}</Animated.View>
  );
}

const NB_CASES_SQUELETTE: Record<string, number> = { TRAIN_RER: 14, METRO: 16, TRAM: 15, CABLE: 2 };

function Squelette({ couleur }: { couleur: string }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const boucle = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    boucle.start();
    return () => boucle.stop();
  }, [pulse]);
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0.24] });
  return (
    <View style={{ flex: 1, overflow: 'hidden' }} pointerEvents="none">
      <View style={[styles.legende, { height: 16 }]} />
      {SECTIONS_TRAFIC.map(section => (
        <View key={section.cle} style={styles.section}>
          <Animated.View style={[styles.squeletteTitre, { backgroundColor: couleur, opacity }]} />
          <View style={styles.grille}>
            {Array.from({ length: NB_CASES_SQUELETTE[section.cle] ?? 8 }, (_, i) => (
              <View key={i} style={styles.pastilleCase}>
                <Animated.View style={[styles.symbole, { borderRadius: 13, backgroundColor: couleur, opacity }]} />
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

// Ce que le volet peut montrer par-dessus la liste : le détail d'une ligne ou le réglage des alertes.
// `alerte` : l'alerte touchée dans la notification qui a ouvert la ligne (affichée « terminée » si elle l'est).
type Vue = { genre: 'ligne'; ligne: LigneTrafic; alerte?: AlerteRecue | null } | { genre: 'alertes' };

export default function TraficScreen({ actif, verre, retour, onDetail, ouvrirId, demandeAlertes }: {
  // Change à chaque demande d'ouverture du réglage des alertes (bouton « + » des paramètres).
  demandeAlertes?: number;
  actif: boolean; verre?: boolean; retour?: number; onDetail?: (ouvert: boolean) => void;
  // Ligne à ouvrir (toucher d'une notification d'alerte) ; `n` change à chaque demande.
  ouvrirId?: { id: string; n: number; alerte?: AlerteRecue | null } | null;
}) {
  const c = useColors();
  const { isDark } = useContext(ThemeContext);
  const [lignes, setLignes] = useState<LigneTrafic[] | null>(null);
  const [erreur, setErreur] = useState(false);
  const derniere = useRef(0);
  const gpe = useGpe();   // partagé avec la carte, qui dessine alors les tracés (gpeEtat.ts)
  const [vueOuverte, setVueOuverte] = useState<Vue | null>(null);
  const secretFait = useRef(false);
  const [largeurGrille, setLargeurGrille] = useState(0);
  // Geste de l'easter egg : appui long (3 secondes, bien plus long qu'un appui long ordinaire) sur le symbole du métro 14.
  const minuteurGeste = useRef<ReturnType<typeof setTimeout> | null>(null);
  const appuiSymbole = useCallback((_code: string, pose: boolean) => {
    if (minuteurGeste.current) { clearTimeout(minuteurGeste.current); minuteurGeste.current = null; }
    if (pose) {
      secretFait.current = false;
      minuteurGeste.current = setTimeout(() => {
        minuteurGeste.current = null; secretFait.current = true;
        basculerGpe();
      }, 3000);
    }
  }, []);
  useEffect(() => () => { if (minuteurGeste.current) clearTimeout(minuteurGeste.current); }, []);
  // Détail d'une ligne ou réglage des alertes : la vue glisse par-dessus la liste (qui reste montée, donc ses symboles
  // restent décodés et réapparaissent sans délai au retour) avec le ressort commun des volets. `vueOuverte` = vue
  // voulue ; `vueMontee` = vue affichée, gardée le temps de l'animation de fermeture.
  const [vueMontee, setVueMontee] = useState<Vue | null>(null);
  const ouverture = useRef(new Animated.Value(0)).current;
  // Vrai quand la vue a fini de glisser : les contenus lourds ne se montent qu'à ce moment (voir TraficDetail).
  const [vueStable, setVueStable] = useState(false);
  const numeroOuverture = useRef(0);   // identifie la dernière ouverture : une fermeture ou une autre ouverture annule le minuteur
  const ouvrirVue = useCallback((v: Vue) => {
    // Repart toujours de zéro : si une fermeture était en cours, la valeur gardée côté JavaScript peut être en retard
    // sur la valeur réelle (animation native) et laisser entrevoir, une image ou deux, l'ancien contenu.
    ouverture.stopAnimation();
    ouverture.setValue(0);
    setVueStable(false);
    setVueMontee(v);
    setVueOuverte(v);
    Animated.spring(ouverture, { toValue: 1, damping: 15, stiffness: 120, mass: 0.5, useNativeDriver: true })
      .start(({ finished }) => { if (finished) setVueStable(true); });
    // Le contenu COMPLET se monte sans attendre la toute fin du ressort (qui oscille encore ~0,5 s) : dès 320 ms.
    const numero = ++numeroOuverture.current;
    setTimeout(() => { if (numeroOuverture.current === numero) setVueStable(true); }, 320);
  }, [ouverture]);
  // Ouvrir une ligne : l'animation démarre tout de suite ; si le détail n'est pas déjà en mémoire (le chargement a
  // commencé au doigt posé), l'écran glisse avec son squelette, qui se fond ensuite dans le contenu.
  const ouvrirLigne = useCallback((l: LigneTrafic) => {
    // Le toucher qui termine le geste secret (appui de 3 s sur le 14) n'ouvre pas la ligne.
    if (secretFait.current) { secretFait.current = false; return; }
    ouvrirVue({ genre: 'ligne', ligne: l });
  }, [ouvrirVue]);
  const fermerLigne = useCallback((immediat = false) => {
    setVueOuverte(null);
    setVueStable(false);
    numeroOuverture.current++;
    ouverture.stopAnimation();
    if (immediat) { ouverture.setValue(0); setVueMontee(null); return; }
    Animated.spring(ouverture, { toValue: 0, damping: 15, stiffness: 120, mass: 0.5, overshootClamping: true, useNativeDriver: true })
      .start(({ finished }) => { if (finished) { ouverture.setValue(0); setVueMontee(null); } });
  }, [ouverture]);

  // Lignes suivies pour les alertes : gardées sur le téléphone et envoyées au serveur (un envoi 0,8 s après le
  // dernier choix, pour ne pas écrire à chaque toucher). Renvoyées au lancement au cas où le serveur les aurait perdues.
  const [suivies, setSuivies] = useState<string[]>([]);
  const suiviesRef = useRef<string[]>([]);
  const [etatAlertes, setEtatAlertes] = useState<EtatAlertes>('ok');
  const minuteurAlertes = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    let annule = false;
    lireLignesSuivies().then(l => {
      if (annule) return;
      suiviesRef.current = l;
      setSuivies(l);
      if (l.length > 0) minuteurAlertes.current = setTimeout(() => { enregistrerLignesSuivies(l).then(e => { if (!annule) setEtatAlertes(e); }); }, 4000);
    });
    return () => { annule = true; if (minuteurAlertes.current) clearTimeout(minuteurAlertes.current); };
  }, []);
  // Ligne retirée depuis les paramètres : la liste du volet suit.
  useEffect(() => ecouterLignesSuivies(l => {
    suiviesRef.current = l;
    setSuivies(l);
    lireBusSuivis().then(setBusSuivis);
  }), []);
  useEffect(() => { if (lignes) memoriserCatalogue(lignes); }, [lignes]);
  const basculerSuivie = useCallback((id: string) => {
    const avant = suiviesRef.current;
    const apres = avant.includes(id) ? avant.filter(x => x !== id) : [...avant, id];
    suiviesRef.current = apres;
    setSuivies(apres);
    if (minuteurAlertes.current) clearTimeout(minuteurAlertes.current);
    minuteurAlertes.current = setTimeout(() => { enregistrerLignesSuivies(apres).then(setEtatAlertes); }, 800);
  }, []);
  // Bus suivis : leur numéro et leur couleur (pour l'écran des alertes) ; l'identifiant est dans `suivies` comme toute ligne.
  const [busSuivis, setBusSuivis] = useState<BusSuivi[]>([]);
  useEffect(() => { lireBusSuivis().then(setBusSuivis); }, []);
  const basculerBus = useCallback((l: LigneTrafic) => {
    setBusSuivis(avant => {
      const apres = avant.some(b => b.id === l.id) ? avant.filter(b => b.id !== l.id) : [...avant, { id: l.id, code: l.code, color: l.color, textColor: l.textColor }];
      enregistrerBusSuivis(apres);
      return apres;
    });
    basculerSuivie(l.id);
  }, [basculerSuivie]);
  // Après le retour à la liste (changement d'onglet) : on attend que le volet soit là pour ouvrir les alertes.
  useEffect(() => {
    if (!demandeAlertes) return;
    const minuteur = setTimeout(() => ouvrirVue({ genre: 'alertes' }), 350);
    return () => clearTimeout(minuteur);
  }, [demandeAlertes, ouvrirVue]);
  // Le volet qu'on referme revient à la liste (une fois l'animation de fermeture du volet finie).
  useEffect(() => {
    if (actif) return;
    const minuteur = setTimeout(() => fermerLigne(true), 500);
    return () => clearTimeout(minuteur);
  }, [actif, fermerLigne]);
  // Toucher l'onglet Trafic alors qu'on est dans le détail d'une ligne ramène au menu principal.
  useEffect(() => { onDetail?.(vueOuverte !== null); }, [vueOuverte, onDetail]);
  // Retour prédictif : le détail d'une ligne (ou le réglage des alertes) suit le geste vers la droite, puis se ferme ou revient.
  useRetourPredictif(actif && vueOuverte !== null, {
    progres: e => ouverture.setValue(1 - e.progres * 0.4),
    annule: () => Animated.spring(ouverture, { toValue: 1, damping: 15, stiffness: 120, mass: 0.5, useNativeDriver: true }).start(),
    valide: () => fermerLigne(),
  });
  const retourVu = useRef(retour);
  useEffect(() => {
    if (retourVu.current === retour) return;
    retourVu.current = retour;
    fermerLigne();
  }, [retour, fermerLigne]);

  // Bus suivis affichés dans la liste (au-dessus du champ de recherche), avec leur état : recalculé à chaque relecture du
  // trafic (`releve`) et quand la liste des bus suivis change.
  const [releve, setReleve] = useState(0);
  const [busAffiches, setBusAffiches] = useState<LigneTrafic[]>([]);
  useEffect(() => {
    let annule = false;
    if (busSuivis.length === 0) { setBusAffiches([]); return; }
    etatDesBus(busSuivis).then(liste => {
      if (!annule) setBusAffiches(avant => avant.length === liste.length
        && avant.every((l, i) => l.id === liste[i].id && l.etat === liste[i].etat && l.nbPerturbations === liste[i].nbPerturbations)
        ? avant : liste);
    });
    return () => { annule = true; };
  }, [busSuivis, releve]);

  const lignesAffichees = useMemo(() => {
    if (!lignes || !gpe) return lignes;
    const dernierMetro = lignes.map(l => l.mode).lastIndexOf('METRO');
    const absentes = LIGNES_GPE.filter(g => !lignes.some(l => l.mode === 'METRO' && l.code === g.code));
    return [...lignes.slice(0, dernierMetro + 1), ...absentes, ...lignes.slice(dernierMetro + 1)];
  }, [lignes, gpe]);

  // `silencieux` : préchargement en arrière-plan, une panne de réseau n'affiche pas d'erreur (le volet réessaiera à l'ouverture).
  const charger = useCallback(async (forcer = false, silencieux = false) => {
    if (forcer) oublierPerturbations();
    if (!silencieux) setErreur(false);
    try {
      const nouvelles = await chargerTrafic();
      // Mêmes lignes, mêmes états : on garde l'ancien tableau (aucun nouveau rendu des 47 pastilles toutes les minutes).
      setLignes(avant => avant && avant.length === nouvelles.length
        && avant.every((l, i) => l.id === nouvelles[i].id && l.etat === nouvelles[i].etat && l.nbPerturbations === nouvelles[i].nbPerturbations)
        ? avant : nouvelles);
      derniere.current = Date.now();
      setReleve(derniere.current);
    } catch {
      if (!silencieux) setErreur(true);
    }
  }, []);

  // Préchargement peu après le lancement de l'app, pour que le volet soit déjà rempli quand on l'ouvre.
  useEffect(() => {
    let minuteur: ReturnType<typeof setTimeout>;
    const tache = InteractionManager.runAfterInteractions(() => { minuteur = setTimeout(() => charger(false, true), 1500); });
    return () => { tache.cancel(); clearTimeout(minuteur); };
  }, [charger]);

  // À l'ouverture du tiroir : chargement si rien n'est encore là, sinon relecture si les données ont plus d'une minute.
  // Quand des données sont déjà affichées, la relecture attend la fin de l'animation du tiroir pour ne pas la saccader.
  useEffect(() => {
    if (!actif || Date.now() - derniere.current <= 60_000) return;
    if (derniere.current === 0) { charger(); return; }
    const minuteur = setTimeout(() => charger(), 600);
    return () => clearTimeout(minuteur);
  }, [actif, charger]);

  // Actualisation automatique toutes les minutes tant que le volet est ouvert (silencieuse : les données affichées restent).
  useEffect(() => {
    if (!actif) return;
    const repetition = setInterval(() => charger(true, true), 60_000);
    return () => clearInterval(repetition);
  }, [actif, charger]);

  // Les lignes perturbées sont les plus souvent ouvertes : leur détail est chargé à l'avance, une à une, quand le
  // volet est ouvert (une seule fois par ouverture ; les autres lignes sont préchargées au toucher).
  const prechauffe = useRef(false);
  useEffect(() => {
    if (!actif) { prechauffe.current = false; return; }
    if (!lignes || prechauffe.current) return;
    prechauffe.current = true;
    // Espacés et plafonnés : le serveur refuse (429) les rafales de requêtes.
    // D'abord les lignes que l'utilisateur suit (alertes), puis les plus perturbées ; trois au plus.
    const suivies3 = lignes.filter(l => suiviesRef.current.includes(l.id));
    const graves = lignes.filter(l => (l.etat === 'perturbe' || l.etat === 'interrompu') && !suiviesRef.current.includes(l.id));
    const aCharger = [...suivies3, ...graves].slice(0, 3);
    const minuteurs = aCharger.map((l, i) => setTimeout(() => prechargerDetailLigne(l.id), 1500 + i * 1400));
    return () => minuteurs.forEach(clearTimeout);
  }, [actif, lignes]);

  // Toucher d'une notification d'alerte : ouvre la ligne concernée (dès que la liste des lignes est chargée).
  const idTraite = useRef(0);
  useEffect(() => {
    if (!ouvrirId || !lignes || idTraite.current === ouvrirId.n) return;
    const demande = ouvrirId;
    const ligne = lignes.find(l => l.id === demande.id);
    idTraite.current = demande.n;
    const ouvrir = (l: LigneTrafic) => ouvrirVue({ genre: 'ligne', ligne: l, alerte: demande.alerte ?? null });
    if (ligne) { ouvrir(ligne); return; }
    // Pas dans la liste : c'est un BUS. Sa fiche est demandée au serveur ; sans réseau, celle gardée par les alertes suffit
    // (numéro et couleurs). Rien n'est ouvert si une autre notification a été touchée entre-temps.
    chargerLigneBus(demande.id)
      .catch(async () => {
        const b = (await lireBusSuivis()).find(x => x.id === demande.id);
        return b ? { ...b, mode: 'BUS' as const, etat: 'normal' as const, nbPerturbations: 0 } : null;
      })
      .then(bus => { if (bus && idTraite.current === demande.n) ouvrir(bus); });
  }, [ouvrirId, lignes, ouvrirVue]);

  const nbPerturbees = (lignes ?? []).filter(l => l.etat === 'perturbe' || l.etat === 'interrompu').length;
  const nbTravaux = (lignes ?? []).filter(l => l.etat === 'travaux').length;
  const partieTravaux = nbTravaux > 0 ? ` · ${nbTravaux} avec travaux` : '';
  const sousTitre = lignes === null
    ? 'État du trafic en temps réel'
    : nbPerturbees === 0 ? (nbTravaux > 0 ? `Trafic normal${partieTravaux}` : 'Trafic normal sur toutes les lignes')
    : `${nbPerturbees} ligne${nbPerturbees > 1 ? 's' : ''} perturbée${nbPerturbees > 1 ? 's' : ''}${partieTravaux}`;

  // La liste (47 symboles) est construite UNE fois et réutilisée tant que ses données ne changent pas : ouvrir une ligne
  // change l'état du volet mais ne doit pas redessiner les 47 pastilles (le thread JavaScript, occupé, retardait le
  // départ de l'animation : « parfois ça met 1 seconde et ça s'affiche sans animation »).
  const defilement = useRef<ScrollView>(null);
  const [rechercheOuverte, setRechercheOuverte] = useState(false);
  // Clavier : le volet n'est pas redimensionné par Android, le clavier le recouvre. On mesure de combien il recouvre la zone de la
  // liste ; le mode recherche de bus s'en sert pour garder sa barre de saisie AU-DESSUS du clavier.
  const [basClavier, setBasClavier] = useState(0);
  const [departBarre, setDepartBarre] = useState(16);
  const clavierConnu = useRef<Record<string, number>>({});
  useEffect(() => {
    AsyncStorage.getItem('@gp_clavier_bus').then(v => { if (v) clavierConnu.current = { ...JSON.parse(v), ...clavierConnu.current }; }).catch(() => {});
  }, []);
  const largeurEcran = () => String(Math.round(Dimensions.get('window').width));
  const ouvrirRechercheBus = useCallback((basBouton: number) => {
    const conteneur: any = defilement.current;
    if (!conteneur?.measureInWindow) { setDepartBarre(16); setRechercheOuverte(true); return; }
    conteneur.measureInWindow((_x: number, y: number, _w: number, h: number) => {
      setDepartBarre(Math.max(16, Math.round(y + h - basBouton)));
      setRechercheOuverte(true);
    });
  }, []);
  useEffect(() => {
    const evtAffiche = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const evtCache = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const a = Keyboard.addListener(evtAffiche, e => {
      // `screenY` = haut du clavier en coordonnées d'écran (fiable avec la barre de gestes) ; à défaut, hauteur d'écran − hauteur du clavier.
      const hautClavier = (e.endCoordinates as any).screenY ?? (Dimensions.get('screen').height - e.endCoordinates.height);
      (defilement.current as any)?.measureInWindow?.((_x: number, y: number, _w: number, h: number) => {
        const recouvert = Math.max(0, Math.round(y + h - hautClavier)) + 12;
        setBasClavier(recouvert);
        if (recouvert > 12 && clavierConnu.current[largeurEcran()] !== recouvert) {
          clavierConnu.current = { ...clavierConnu.current, [largeurEcran()]: recouvert };
          AsyncStorage.setItem('@gp_clavier_bus', JSON.stringify(clavierConnu.current)).catch(() => {});
        }
      });
    });
    const b = Keyboard.addListener(evtCache, () => setBasClavier(0));
    return () => { a.remove(); b.remove(); };
  }, []);
  const contenuListe = useMemo(() => lignesAffichees ? (
        <ListeFondue verre={verre}>
        <ScrollView
          ref={defilement}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 8, paddingTop: PANEL_CONTENT_TOP_PAD, paddingBottom: FONDU_BAS + 4 }}
        >
          {/* Légende : chaque rond avec son mot forme un bloc ; les blocs passent à la ligne si l'écran est étroit. */}
          <View style={styles.legende}>
            {([['interrompu', 'Interrompu', 9], ['perturbe', 'Perturbé', 9], ['travaux', 'Travaux', 11], ['info', 'Info', 9]] as const).map(([etat, libelle, taille]) => (
              <View key={etat} style={styles.legendeItem}>
                <View style={styles.legendePoint}><PointEtat etat={etat} taille={taille} /></View>
                <Text style={[styles.legendeTexte, { color: c.textSub }]}>{libelle}</Text>
              </View>
            ))}
          </View>
          {SECTIONS_TRAFIC.map(section => {
            const deSection = lignesAffichees.filter(l => section.modes.includes(l.mode));
            if (deSection.length === 0) return null;
            return (
              <View key={section.cle} style={styles.section}>
                <View style={styles.sectionTitre}>
                  <ExpoImage source={{ uri: MODE_ICONS[section.icone] ?? MODE_ICONS['BUS'] }} style={[styles.sectionIcone, { tintColor: c.textSub }]} contentFit="contain" />
                  <Text style={[styles.sectionTexte, { color: c.textSub }]}>{section.libelle.toUpperCase()}</Text>
                </View>
                <View style={styles.grille} onLayout={e => setLargeurGrille(e.nativeEvent.layout.width)}>
                  {deSection.map((l, i) => {
                    const pastille = <Pastille key={l.id} ligne={l} fond={verre ? c.bgCard : c.bg} sombre={isDark} onPress={() => ouvrirLigne(l)} onAppui={appuiSymbole} />;
                    if (!l.id.startsWith('gpe-')) return pastille;
                    // Position (colonne, rangée) de chaque case dans la grille à cases de 50 px espacées de 6 px.
                    const colonnes = largeurGrille > 0 ? Math.max(1, Math.floor((largeurGrille + 6) / 56)) : 6;
                    const i14 = deSection.findIndex(x => x.mode === 'METRO' && x.code === '14');
                    const dx = ((i14 % colonnes) - (i % colonnes)) * 56;
                    const dy = (Math.floor(i14 / colonnes) - Math.floor(i / colonnes)) * 56;
                    return <Apparition key={l.id} rang={+l.code - 15} dx={dx} dy={dy}>{pastille}</Apparition>;
                  })}
                </View>
              </View>
            );
          })}
          {/* Catégorie « Bus » : même titre que les autres modes ; dessous, seulement les bus que l'utilisateur SUIT (cloche),
              puis le champ de recherche (demandes de l'utilisateur : jamais tous les bus). */}
          <View style={styles.section}>
            <View style={styles.sectionTitre}>
              <ExpoImage source={{ uri: MODE_ICONS['BUS'] }} style={[styles.sectionIcone, { tintColor: c.textSub }]} contentFit="contain" />
              <Text style={[styles.sectionTexte, { color: c.textSub }]}>BUS</Text>
            </View>
            {busAffiches.length > 0 && (
              <View style={[styles.grille, { marginBottom: 10 }]}>
                {busAffiches.map(l => <Pastille key={l.id} ligne={l} fond={verre ? c.bgCard : c.bg} sombre={isDark} onPress={() => ouvrirLigne(l)} />)}
              </View>
            )}
          </View>
          {/* Faux champ : le toucher ouvre le mode recherche (titre « Bus » en haut, résultats défilants, barre en bas). */}
          <BoutonRechercheBus onPress={ouvrirRechercheBus} />
        </ScrollView>
        </ListeFondue>
  ) : null, [lignesAffichees, busAffiches, verre, isDark, c, largeurGrille, ouvrirLigne, appuiSymbole]);

  // EN-TÊTE À DEUX COUCHES, pilotées par la MÊME animation que le glissement (valeur native `ouverture`), sans aucune
// bascule de texte à un instant précis : « Info trafic » (liste) s'efface sur le premier tiers, puis l'en-tête de la vue
// (nom de la ligne, ou « Alertes trafic ») apparaît. La couche de la vue garde son contenu pendant toute la fermeture
// (`vueMontee`) : plus d'image où l'on verrait l'ancien titre.
  const ligneMontee = vueMontee?.genre === 'ligne' ? vueMontee.ligne : null;
  const enteteListe = (
    <PanelHeader
      cle="liste"
      icon={<IconInfoTraficCouleur size={26} dotColor={c.text} />}
      title="Info trafic"
      subtitle={sousTitre}
      right={<PanelIconAction cibleRef={refCible('cloche')} icon={<Icon name="notifications" size={18} color={c.accent} />} label="Alertes trafic" onPress={() => ouvrirVue({ genre: 'alertes' })} />}
    />
  );
  const enteteVue = vueMontee ? (
    <PanelHeader
      cle="vue"
      icon={ligneMontee
        // Même image, même taille (42 px) que dans la liste, réduite à 30 px par une mise à l'échelle : déjà décodée.
        ? (ligneMontee.mode === 'BUS'
          ? <View style={{ minWidth: 34, height: 24, borderRadius: 12, paddingHorizontal: 7, backgroundColor: '#' + ligneMontee.color, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#' + ligneMontee.textColor, fontSize: 12, fontFamily: 'GrandParis-Bold', includeFontPadding: false }} numberOfLines={1}>{ligneMontee.code}</Text>
            </View>
          : <View style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }}>
              <ExpoImage source={{ uri: symboleLigne(ligneMontee.mode, ligneMontee.code, isDark) ?? '' }} style={{ width: 42, height: 42, transform: [{ scale: 30 / 42 }] }} contentFit="contain" />
            </View>)
        : <Icon name="notifications" size={26} color={c.accent} />}
      title={ligneMontee ? libelleLigne(ligneMontee) : 'Alertes trafic'}
      subtitle={ligneMontee ? LIBELLE_ETAT[ligneMontee.etat]
        : (suivies.length === 0 ? 'Aucune ligne suivie' : `${suivies.length} ligne${suivies.length > 1 ? 's' : ''} suivie${suivies.length > 1 ? 's' : ''}`)}
      subtitleIcon={ligneMontee && ligneMontee.etat !== 'normal' ? <PointEtat etat={ligneMontee.etat} taille={ligneMontee.etat === 'travaux' ? 13 : 10} /> : undefined}
      right={<PanelPillAction label="Retour" onPress={() => fermerLigne()} />}
    />
  ) : null;
  const entete = (
    <View>
      <Animated.View
        style={{ opacity: ouverture.interpolate({ inputRange: [0, 0.3], outputRange: [1, 0], extrapolate: 'clamp' }) }}
        pointerEvents={vueOuverte ? 'none' : 'auto'}
      >
        {enteteListe}
      </Animated.View>
      {enteteVue && (
        <Animated.View
          style={{ position: 'absolute', top: 0, left: 0, right: 0, opacity: ouverture.interpolate({ inputRange: [0.3, 0.7], outputRange: [0, 1], extrapolate: 'clamp' }) }}
          pointerEvents={vueOuverte ? 'auto' : 'none'}
        >
          {enteteVue}
        </Animated.View>
      )}
    </View>
  );

  return (
    <PanelLayout title="" entete={entete}
    >
      <View style={{ flex: 1 }}>
        <Animated.View
          style={{ flex: 1, opacity: ouverture.interpolate({ inputRange: [0, 0.25], outputRange: [1, 0], extrapolate: 'clamp' }), transform: [{ translateX: ouverture.interpolate({ inputRange: [0, 1], outputRange: [0, -28], extrapolate: 'clamp' }) }] }}
          pointerEvents={vueOuverte ? 'none' : 'auto'}
        >
      <View style={{ flex: 1, opacity: rechercheOuverte ? 0 : 1 }} pointerEvents={rechercheOuverte ? 'none' : 'auto'}>
      {lignes === null && !erreur ? (
        <Squelette couleur={c.textSub} />
      ) : lignes === null ? (
        <View style={styles.centre}>
          <PanelEmptyState
            icon={<Icon name="info-trafic" size={44} color={c.textSub} />}
            title="Impossible de charger le trafic"
            description="Vérifie ta connexion, puis réessaie."
          />
          <Bouton titre="Réessayer" taille="moyen" onPress={() => charger(true)} style={styles.reessayer} />
        </View>
      ) : contenuListe}
      </View>
      {/* Mode recherche de bus : prend la place de la liste (celle-ci reste montée, invisible, pour garder sa position). */}
      {rechercheOuverte && (
        <RechercheBus onOuvrir={ouvrirLigne} onFermer={() => setRechercheOuverte(false)} basClavier={basClavier} depart={departBarre} prevu={clavierConnu.current[largeurEcran()] ?? 0} suivies={suivies} onBasculerBus={basculerBus} />
      )}
        </Animated.View>
        {vueMontee && (
          <Animated.View
            style={[StyleSheet.absoluteFill, { opacity: ouverture.interpolate({ inputRange: [0.4, 0.9], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ translateX: ouverture.interpolate({ inputRange: [0, 1], outputRange: [48, 0] }) }] }]}
            pointerEvents={vueOuverte ? 'auto' : 'none'}
          >
            {vueMontee.genre === 'ligne'
              ? <TraficDetail key={vueMontee.ligne.id} ligne={vueMontee.ligne} alerte={vueMontee.alerte ?? null} verre={verre} pret={vueStable} />
              : <AlertesTrafic lignes={lignes} suivies={suivies} onBasculer={basculerSuivie} bus={busSuivis} onBasculerBus={basculerBus} etat={etatAlertes} verre={verre} />}
          </Animated.View>
        )}
      </View>
    </PanelLayout>
  );
}

const styles = StyleSheet.create({
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  squeletteTitre: { height: 12, width: 110, borderRadius: 6, marginLeft: 4, marginBottom: 12 },
  reessayer: { marginBottom: 40 },
  legende: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 4, marginTop: 0, marginBottom: 4, marginLeft: 4 },
  legendeItem: { flexDirection: 'row', alignItems: 'center' },
  legendePoint: { marginRight: 6 },
  legendeTexte: { fontSize: 12, fontFamily: 'GrandParis-Medium' },
  section: { marginTop: 14 },
  sectionTitre: { flexDirection: 'row', alignItems: 'center', marginLeft: 4, marginBottom: 10, gap: 8 },
  sectionIcone: { width: 18, height: 18 },
  sectionTexte: { fontSize: 12, fontFamily: 'GrandParis-Bold', letterSpacing: 0.8 },
  grille: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  busBascule: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 44, paddingHorizontal: 14, borderRadius: 14 },
  busTexte: { fontSize: 14, fontFamily: 'GrandParis-Medium' },
  // La case est un peu plus grande que le symbole pour que le point d'état, qui dépasse du coin, ne soit pas coupé.
  pastilleCase: { width: 50, height: 50, alignItems: 'center', justifyContent: 'center' },
  pastilleCaseBus: { width: undefined, minWidth: 50 },   // « N122 », « 1234 » : la case s'élargit au lieu de déborder
  symbole: { width: 42, height: 42 },
  pastille: { minWidth: 48, height: 32, borderRadius: 12, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  pastilleTexte: { fontSize: 14, fontFamily: 'GrandParis-Bold' },
  pastillePoint: { position: 'absolute', top: 1, right: 1 },
});
