import { useEffect, useRef, useState } from 'react';
import { Dimensions, Image, Keyboard, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import Reanimee, { Easing, FadeIn, FadeInDown, FadeOut, LinearTransition, SlideInDown, ZoomIn, ZoomOut, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useColors } from './theme';
import { Bouton, Champ, LienTexte } from './controles';
import { Icon } from './Icon';
import { Avertissement, Carte, PageReglages } from './reglages/composants';
import { APP_VERSION, SIGNALEMENT_JETON, SIGNALEMENT_CLE } from './constants';
import {
  envoyerSignalement, limiteDetails, ErreurSignalement, TITRE_MAX, IMAGE_MAX_OCTETS, IMAGE_COTE_MAX, type TypeSignalement,
} from './signalement';

// Formulaire de signalement natif ; l'envoi est dans signalement.ts.

// Ce formulaire ne sert qu'à signaler des bugs (décision du 02/12/2026) : le type est toujours « bug », sans choix pour l'utilisateur.
const TYPE: TypeSignalement = 'bug';

const SYSTEME = Platform.OS === 'android' ? `Android ${Platform.constants.Release}` : `${Platform.OS} ${Platform.Version}`;
const INFOS = `Grand Paname ${APP_VERSION} · ${SYSTEME}`;

type Capture = { apercu: string; octets: Uint8Array };

// ── Mouvements ─────────────────────────────────────────────────────────────────
// Les cartes ne sont jamais mises en fondu (leur ombre Android se salirait en transparence) : elles se déplacent ;
// les fondus et les zooms sont réservés à ce qu'elles contiennent. Reanimated suit le réglage « animations réduites ».
const COURBE = Easing.bezier(0.22, 1, 0.36, 1);                     // la courbe douce des tiroirs
const SUIVRE = LinearTransition.duration(260).easing(COURBE);       // ce qui se décale quand un élément apparaît
const APPARAIT = FadeIn.duration(180);
const DISPARAIT = FadeOut.duration(120);
const arriveeTexte = (rang: number) => FadeInDown.delay(160 + rang * 70).duration(320).easing(COURBE);

// Les deux modules d'image sont chargés au moment de s'en servir : une app construite sans eux (ancienne app dev)
// démarre et envoie quand même des signalements, sans capture.
const selecteurImages = () => require('expo-image-picker') as typeof import('expo-image-picker');
const retoucheImages = () => require('expo-image-manipulator') as typeof import('expo-image-manipulator');

// Réduit l'image et la réenregistre en JPEG, ce qui retire les informations cachées de la photo.
async function preparerCapture(uri: string, largeur: number, hauteur: number): Promise<Capture> {
  const { ImageManipulator, SaveFormat } = retoucheImages();
  const retouche = ImageManipulator.manipulate(uri);
  if (Math.max(largeur, hauteur) > IMAGE_COTE_MAX) retouche.resize(largeur >= hauteur ? { width: IMAGE_COTE_MAX } : { height: IMAGE_COTE_MAX });
  const rendu = await retouche.renderAsync();
  for (const compress of [0.82, 0.7, 0.55]) {
    const sortie = await rendu.saveAsync({ format: SaveFormat.JPEG, compress, base64: true });
    const binaire = atob(sortie.base64!);
    if (binaire.length <= IMAGE_MAX_OCTETS) return { apercu: sortie.uri, octets: Uint8Array.from(binaire, x => x.charCodeAt(0)) };
  }
  throw new ErreurSignalement('Cette image est trop lourde.');
}

export function FormulaireSignalement({ onFermer }: { onFermer: () => void }) {
  const c = useColors();
  const [titre, setTitre] = useState('');
  const [details, setDetails] = useState('');
  const [email, setEmail] = useState('');
  const [capture, setCapture] = useState<Capture | null>(null);
  const [preparation, setPreparation] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const [numero, setNumero] = useState<number | null>(null);

  // Le clavier recouvre le bas de la page : on la raccourcit d'autant.
  const page = useRef<View>(null);
  const basClavier = useSharedValue(0);
  const place = useAnimatedStyle(() => ({ paddingBottom: basClavier.value }));
  const monter = (v: number) => { basClavier.value = withTiming(v, { duration: 240, easing: COURBE }); };
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', e => {
      const hautClavier = e.endCoordinates.screenY ?? Dimensions.get('screen').height - e.endCoordinates.height;
      page.current?.measureInWindow((_x, y, _l, h) => monter(Math.max(0, Math.round(y + h - hautClavier))));
    });
    const b = Keyboard.addListener('keyboardDidHide', () => monter(0));
    return () => { a.remove(); b.remove(); };
  }, []);

  const choisirCapture = async () => {
    setErreur('');
    try {
      // Sélecteur de photos du système : il ne demande aucune autorisation.
      const choix = await selecteurImages().launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (choix.canceled) return;
      setPreparation(true);
      const image = choix.assets[0];
      setCapture(await preparerCapture(image.uri, image.width, image.height));
    } catch (e) {
      setErreur(e instanceof ErreurSignalement ? e.message : 'Cette image ne peut pas être lue.');
    } finally {
      setPreparation(false);
    }
  };

  const envoyer = async () => {
    Keyboard.dismiss();
    setErreur('');
    setEnvoi(true);
    try {
      setNumero(await envoyerSignalement({ type: TYPE, titre, details, email, image: capture?.octets }, INFOS, { jeton: SIGNALEMENT_JETON, cle: SIGNALEMENT_CLE }));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      setErreur(e instanceof ErreurSignalement ? e.message : 'Envoi impossible pour le moment. Réessaie plus tard.');
    } finally {
      setEnvoi(false);
    }
  };

  const recommencer = () => { setTitre(''); setDetails(''); setCapture(null); setErreur(''); setNumero(null); };
  const disponible = !!SIGNALEMENT_JETON && !!SIGNALEMENT_CLE;

  return (
    <View ref={page} collapsable={false} style={{ flex: 1 }}>
      <Reanimee.View style={[{ flex: 1 }, place]}>
      <PageReglages icone="bug" titre="Signalement" sousTitre="Un bug à nous signaler ?" action="Fermer" onAction={onFermer}>
        {!disponible ? (
          <Carte style={styles.fin}>
            <Text style={[styles.texte, { color: c.text }]}>Le formulaire n’est pas disponible dans cette version de l’app.</Text>
            <Bouton titre="Nous écrire par e-mail" onPress={() => { Linking.openURL('mailto:contact@panamedev.fr').catch(() => {}); }} style={styles.pleineLargeur} />
          </Carte>
        ) : numero !== null ? (
          <Reanimee.View key="merci" entering={SlideInDown.duration(420).easing(COURBE)}>
            <Carte style={styles.fin}>
              <Reanimee.View entering={ZoomIn.delay(220).springify().damping(11).stiffness(180).mass(0.6)} style={[styles.rondValide, { backgroundColor: c.pillCenter }]}>
                <Icon name="valider" size={40} color={c.accent} />
              </Reanimee.View>
              <Reanimee.Text entering={arriveeTexte(1)} style={[styles.merci, { color: c.text }]}>Merci !</Reanimee.Text>
              <Reanimee.Text entering={arriveeTexte(2)} style={[styles.texte, { color: c.textSub }]}>
                {Number.isFinite(numero) && numero > 0 ? `Ton signalement n° ${numero} est bien arrivé.` : 'Ton signalement est bien arrivé.'}
              </Reanimee.Text>
              <Reanimee.View entering={arriveeTexte(3)} style={styles.suites}>
                <Bouton titre="Fermer" onPress={onFermer} style={styles.pleineLargeur} />
                <LienTexte titre="Envoyer un autre signalement" onPress={recommencer} />
              </Reanimee.View>
            </Carte>
          </Reanimee.View>
        ) : (
          <>
            <Carte style={styles.carte}>
              <Champ titre="En bref" value={titre} onChangeText={setTitre} maxLength={TITRE_MAX} editable={!envoi}
                placeholder="Ex. L’appli plante au lancement" />
              <Champ titre="Détails" facultatif value={details} onChangeText={setDetails} maxLength={limiteDetails(INFOS)} editable={!envoi}
                multiline textAlignVertical="top" placeholder="Comment ça arrive, que faisais-tu juste avant ?" style={styles.long} />
            </Carte>
            <Reanimee.View layout={SUIVRE}>
            <Carte style={styles.carte}>
              <Text style={[styles.libelle, { color: c.text }]}>Capture d’écran<Text style={[styles.facultatif, { color: c.textSub }]}>  (facultatif)</Text></Text>
              <View style={styles.capture}>
                {capture ? (
                  <Reanimee.View key={capture.apercu} entering={ZoomIn.springify().damping(14).stiffness(200).mass(0.6)} exiting={ZoomOut.duration(160)}>
                    <Image source={{ uri: capture.apercu }} style={[styles.vignette, { borderColor: c.borderCard }]} />
                  </Reanimee.View>
                ) : null}
                <Reanimee.View layout={SUIVRE}>
                  <Bouton titre={capture ? 'Changer' : 'Ajouter une image'} onPress={choisirCapture} variante="secondaire" taille="moyen" occupe={preparation} desactive={envoi} />
                </Reanimee.View>
                {capture ? (
                  <Reanimee.View layout={SUIVRE} entering={APPARAIT} exiting={DISPARAIT}>
                    <LienTexte titre="Retirer" ton="secondaire" onPress={() => setCapture(null)} desactive={envoi} />
                  </Reanimee.View>
                ) : null}
              </View>
              <Champ titre="Ton e-mail" facultatif value={email} onChangeText={setEmail} maxLength={200} editable={!envoi}
                keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" placeholder="Pour te répondre" />
            </Carte>
            </Reanimee.View>
            {erreur ? <Reanimee.View key={erreur} entering={FadeInDown.duration(240).easing(COURBE)} exiting={DISPARAIT}><Avertissement texte={erreur} /></Reanimee.View> : null}
            <Reanimee.View layout={SUIVRE}>
              <Bouton titre="Envoyer" onPress={envoyer} occupe={envoi || preparation} style={styles.pleineLargeur} />
              <Text style={[styles.mention, { color: c.textSub }]}>La version de l’app et celle de ton système sont jointes à l’envoi : {INFOS}.</Text>
            </Reanimee.View>
          </>
        )}
      </PageReglages>
      </Reanimee.View>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: { paddingTop: 14, paddingBottom: 14 },
  libelle: { fontSize: 14, fontFamily: 'GrandParis-Medium', marginBottom: 6, marginHorizontal: 2 },
  facultatif: { fontSize: 12, fontFamily: 'GrandParis-Light' },
  long: { minHeight: 110, maxHeight: 220 },
  capture: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
  vignette: { width: 56, height: 56, borderRadius: 12, borderWidth: 1 },
  pleineLargeur: { alignSelf: 'stretch', marginTop: 8 },
  suites: { alignSelf: 'stretch', alignItems: 'center', gap: 8 },
  rondValide: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  mention: { fontSize: 11, lineHeight: 15, fontFamily: 'GrandParis-Light', textAlign: 'center', marginTop: 10, marginHorizontal: 8 },
  fin: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  merci: { fontSize: 20, fontFamily: 'GrandParis-Bold' },
  texte: { fontSize: 14, lineHeight: 19, fontFamily: 'GrandParis-Light', textAlign: 'center' },
});
