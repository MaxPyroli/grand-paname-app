import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useColors } from './theme';

// Petit bouton pastille (fond teinté à la couleur d'accent, texte accent en
// gras) — pensé pour les actions secondaires d'en-tête (ex: "Modifier" dans
// Favoris), à réutiliser plutôt que de recopier le style à chaque écran.
export function PillButton({ label, onPress }: { label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <TouchableOpacity
      onPress={onPress}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      style={[styles.pill, { backgroundColor: c.accent + '18' }]}
    >
      <Text style={[styles.label, { color: c.accent }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pill: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 20 },
  label: { fontSize: 13, fontFamily: 'GrandParis-Bold' },
});
