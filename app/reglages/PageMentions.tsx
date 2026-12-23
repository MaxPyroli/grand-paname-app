import { StyleSheet, Text } from 'react-native';
import { useColors } from '../theme';
import { Carte, LigneTexte, PageReglages } from './composants';
import { DATE_MENTIONS, SECTIONS_MENTIONS, URL_CONFIDENTIALITE } from '../mentions';

// Page « Mentions légales et crédits » des Paramètres. Le contenu est dans mentions.ts ; ici, seulement l'assemblage des
// composants communs des Paramètres (voir composants.tsx et docs/guide-graphique.md).
export function PageMentions({ onRetour }: { onRetour: () => void }) {
  const c = useColors();
  return (
    <PageReglages icone="panneau" titre="Mentions légales" sousTitre="Sources et crédits" action="Retour" onAction={onRetour}>
      {SECTIONS_MENTIONS.map(section => (
        <Carte key={section.titre} titre={section.titre}>
          {section.mentions.map((m, i) => <LigneTexte key={m.titre} titre={m.titre} texte={m.texte} lien={m.lien} libelleLien={m.libelleLien} trait={i > 0} />)}
        </Carte>
      ))}
      <Carte>
        <LigneTexte titre="Politique de confidentialité" texte="Les données personnelles, les services techniques utilisés et vos droits." lien={URL_CONFIDENTIALITE} libelleLien="Lire la politique de confidentialité" />
      </Carte>
      <Text style={[styles.maj, { color: c.textSub }]}>Dernière mise à jour : {DATE_MENTIONS}</Text>
    </PageReglages>
  );
}

const styles = StyleSheet.create({
  maj: { fontSize: 11, fontFamily: 'GrandParis-Light', textAlign: 'center', marginTop: 4 },
});
