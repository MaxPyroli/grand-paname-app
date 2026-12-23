import { StyleSheet, ActivityIndicator, Pressable, Text, TextInput, TouchableOpacity, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import Reanimee, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useColors } from './theme';
import { useTexteSurAccent } from './surface';

// Boutons, liens et champs communs à toute l'app (hors Paramètres, dont les composants sont dans reglages/composants.tsx).
// Un nouvel écran les utilise tels quels : jamais de bouton ni de champ refait à la main (voir docs/guide-graphique.md).

// ── Bouton ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// Trois tailles : « grand » (fenêtres, formulaires : 48), « moyen » (réessayer, actions d'une carte : 40) et « petit »
// (pastilles d'action, choix d'une notification : 32). Trois variantes : « principal » (fond accent, texte noir en
// sombre et blanc en clair), « secondaire » (fond léger, texte accent) et « discret » (sans fond, texte secondaire).
// S'enfonce un peu sous le doigt ; `occupe` remplace le texte par un rond qui tourne (le bouton garde sa largeur).
export type VarianteBouton = 'principal' | 'secondaire' | 'discret';
export type TailleBouton = 'grand' | 'moyen' | 'petit';
const TAILLES: Record<TailleBouton, { hauteur: number; texte: number; gras: boolean; marge: number }> = {
  grand: { hauteur: 48, texte: 15, gras: true, marge: 20 },
  moyen: { hauteur: 40, texte: 14, gras: true, marge: 24 },
  petit: { hauteur: 32, texte: 13, gras: false, marge: 14 },
};

export function Bouton({ titre, onPress, variante = 'principal', taille = 'grand', occupe, desactive, style, accessibilityLabel }: {
  titre: string; onPress: () => void; variante?: VarianteBouton; taille?: TailleBouton; occupe?: boolean; desactive?: boolean;
  // Mise en page autour du bouton (flex, marges, alignement), jamais son aspect.
  style?: StyleProp<ViewStyle>; accessibilityLabel?: string;
}) {
  const c = useColors();
  const texteSurAccent = useTexteSurAccent();
  const t = TAILLES[taille];
  const fond = variante === 'principal' ? c.accent : variante === 'secondaire' ? c.pillCenter : 'transparent';
  const couleurTexte = variante === 'principal' ? texteSurAccent : variante === 'secondaire' ? c.accent : c.textSub;
  const enfonce = useSharedValue(1);
  const forme = useAnimatedStyle(() => ({ transform: [{ scale: enfonce.value }] }));
  return (
    <Pressable
      onPress={onPress} disabled={desactive || occupe}
      onPressIn={() => { enfonce.value = withTiming(0.97, { duration: 90 }); }}
      onPressOut={() => { enfonce.value = withSpring(1, { damping: 12, stiffness: 220, mass: 0.5 }); }}
      accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? titre} accessibilityState={{ disabled: !!desactive, busy: !!occupe }}
      style={[desactive && styles.attenue, style]}
    >
      <Reanimee.View style={[{ height: t.hauteur, borderRadius: t.hauteur / 2, paddingHorizontal: t.marge, backgroundColor: fond }, styles.bouton, forme]}>
        <Text style={{ fontSize: t.texte, fontFamily: t.gras ? 'GrandParis-Bold' : 'GrandParis-Medium', color: couleurTexte, opacity: occupe ? 0 : 1 }} numberOfLines={1}>{titre}</Text>
        {occupe ? (
          <Reanimee.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)} style={styles.rond}><ActivityIndicator size="small" color={couleurTexte} /></Reanimee.View>
        ) : null}
      </Reanimee.View>
    </Pressable>
  );
}

// ── Lien ───────────────────────────────────────────────────────────────────────────────────────────────────────────
// Texte cliquable sans fond (ex. « Envoyer un autre signalement »). `ton` : accent (par défaut) ou secondaire.
export function LienTexte({ titre, onPress, ton = 'accent', petit, desactive }: { titre: string; onPress: () => void; ton?: 'accent' | 'secondaire'; petit?: boolean; desactive?: boolean }) {
  const c = useColors();
  return (
    <TouchableOpacity activeOpacity={0.6} onPress={onPress} disabled={desactive} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }} accessibilityRole="link" style={[styles.lien, desactive && styles.attenue]}>
      <Text style={{ fontSize: petit ? 12 : 14, fontFamily: 'GrandParis-Medium', color: ton === 'accent' ? c.accent : c.textSub }}>{titre}</Text>
    </TouchableOpacity>
  );
}

// ── Champ ──────────────────────────────────────────────────────────────────────────────────────────────────────────
// Libellé (avec « facultatif » au besoin) puis zone de saisie sur fond discret. Reçoit les propriétés d'un `TextInput`.
export function Champ({ titre, facultatif, style, ...saisie }: { titre: string; facultatif?: boolean } & TextInputProps) {
  const c = useColors();
  return (
    <View style={styles.champ}>
      <Text style={[styles.libelle, { color: c.text }]}>
        {titre}{facultatif ? <Text style={[styles.facultatif, { color: c.textSub }]}>  (facultatif)</Text> : null}
      </Text>
      <TextInput
        accessibilityLabel={titre}
        placeholderTextColor={c.textSub}
        selectionColor={c.accent}
        style={[styles.saisie, { color: c.text, backgroundColor: c.bgSubtle, borderColor: c.borderCard }, style]}
        {...saisie}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bouton: { alignItems: 'center', justifyContent: 'center' },
  rond: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  attenue: { opacity: 0.4 },
  lien: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 8, alignSelf: 'center' },
  champ: { marginTop: 14 },
  libelle: { fontSize: 14, fontFamily: 'GrandParis-Medium', marginBottom: 6, marginHorizontal: 2 },
  facultatif: { fontSize: 12, fontFamily: 'GrandParis-Light' },
  saisie: { borderWidth: 1, borderRadius: 15, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, fontFamily: 'GrandParis-Regular', minHeight: 44 },
});
