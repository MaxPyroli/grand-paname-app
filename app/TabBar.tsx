import React, { useContext } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ThemeContext, useColors } from './theme';
import { Icon, IconAccueilCouleur, IconFavorisCouleur, IconInfoTraficCouleur, IconScannerNavigoCouleur } from './Icon';

// 'gauche' et 'scanner' sont de "vraies pages" (FullPageModal, plein écran,
// pas de carte visible dessous) ; 'favoris' et 'trafic' restent des tiroirs
// qui glissent par-dessus la carte — voir App.tsx pour les deux mécanismes.
export type ActiveTab = 'accueil' | 'favoris' | 'trafic' | 'gauche' | 'scanner';

export const NAV_BAR_BOTTOM = 16;
export const NAV_BAR_HEIGHT = 58;

// Barre de navigation flottante, partagée entre l'écran principal (Accueil/
// Favoris/Trafic) et chaque FullPageModal (Bientôt/Scanner) — avant, un
// <Modal> plein écran masquait la barre puisqu'elle vivait uniquement dans
// l'arbre principal ; en la rendant ici, n'importe quelle page peut
// l'afficher elle-même et rester joignable sans devoir fermer la page.
// `showExtraTabs` masque symétriquement les deux onglets extrêmes (Bientôt
// à gauche, Scanner à droite) — Bientôt n'a pas de contenu propre, donc pas
// de raison de l'afficher seul si Scanner (le vrai déclencheur du réglage,
// "Scanner Navigo (bêta)" dans Paramètres > Avancé) est caché.
export function TabBar({ activeTab, onChangeTab, showExtraTabs }: { activeTab: ActiveTab; onChangeTab: (tab: ActiveTab) => void; showExtraTabs: boolean }) {
  const c = useColors();
  const { isDark } = useContext(ThemeContext);
  const dotColor = isDark ? '#FFFFFF' : '#0F2544';

  return (
    <View style={[styles.floatingTabBar, { backgroundColor: c.bgFloat }]}>
      {showExtraTabs && (
        <TouchableOpacity style={styles.tabItem} onPress={() => onChangeTab('gauche')}>
          <View style={[styles.tabPill, activeTab === 'gauche' && { backgroundColor: c.pillActive }]}>
            {/* Pas encore d'icône dédiée : contenu de cet onglet pas encore
                décidé — un simple point neutre plutôt qu'une icône qui
                suggérerait une fonction précise. */}
            <View style={{ width: 9, height: 9, borderRadius: 4.5, backgroundColor: activeTab === 'gauche' ? dotColor : c.textTab }} />
          </View>
          <Text style={[styles.tabLabel, { color: activeTab === 'gauche' ? c.text : c.textTab }]}>Bientôt</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity style={styles.tabItem} onPress={() => onChangeTab('favoris')}>
        <View style={[styles.tabPill, activeTab === 'favoris' && { backgroundColor: c.pillActive }]}>
          {activeTab === 'favoris'
            ? <IconFavorisCouleur size={20} dotColor={dotColor} />
            : <Icon name="favoris" size={20} color={c.textTab} />}
        </View>
        <Text style={[styles.tabLabel, { color: activeTab === 'favoris' ? c.text : c.textTab }]}>Favoris</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.tabItem} onPress={() => onChangeTab('accueil')}>
        <View style={[styles.tabPill, styles.tabPillCenter, activeTab === 'accueil' && { backgroundColor: c.pillCenter }]}>
          {activeTab === 'accueil'
            ? <IconAccueilCouleur size={22} dotColor={dotColor} />
            : <Icon name="accueil" size={22} color={c.textTab} />}
        </View>
        <Text style={[styles.tabLabel, { color: activeTab === 'accueil' ? c.text : c.textTab }]}>Accueil</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.tabItem} onPress={() => onChangeTab('trafic')}>
        <View style={[styles.tabPill, activeTab === 'trafic' && { backgroundColor: c.pillActive }]}>
          {activeTab === 'trafic'
            ? <IconInfoTraficCouleur size={20} dotColor={dotColor} />
            : <Icon name="info-trafic" size={20} color={c.textTab} />}
        </View>
        <Text style={[styles.tabLabel, { color: activeTab === 'trafic' ? c.text : c.textTab }]}>Trafic</Text>
      </TouchableOpacity>
      {showExtraTabs && (
        <TouchableOpacity style={styles.tabItem} onPress={() => onChangeTab('scanner')}>
          <View style={[styles.tabPill, activeTab === 'scanner' && { backgroundColor: c.pillActive }]}>
            {activeTab === 'scanner'
              ? <IconScannerNavigoCouleur size={20} dotColor={dotColor} />
              : <Icon name="scanner-navigo" size={20} color={c.textTab} />}
          </View>
          <Text style={[styles.tabLabel, { color: activeTab === 'scanner' ? c.text : c.textTab }]}>Scanner</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  floatingTabBar: {
    position: 'absolute', bottom: NAV_BAR_BOTTOM, alignSelf: 'center',
    width: '88%', height: NAV_BAR_HEIGHT, borderRadius: 30,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12, shadowRadius: 12, elevation: 16, zIndex: 9999, paddingHorizontal: 6,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabPill: { width: 56, height: 28, borderRadius: 999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  tabPillCenter: { width: 64, height: 32 },
  tabLabel: { fontFamily: 'GrandParis-Medium', fontSize: 10 },
});
