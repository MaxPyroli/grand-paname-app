// Signalements : envoi direct à l'API du formulaire public de Tool Proj (voir
// docs/integrer-le-formulaire.md dans Tool Proj, ou l'outil get_intake_integration du connecteur).
// Le jeton du projet et la clé publique viennent de app/.env : le dépôt est public.

const API = 'https://rsstlrtbyhuixkhpynux.supabase.co';

export const TITRE_MAX = 200;
export const DETAILS_MAX = 5000;
export const IMAGE_MAX_OCTETS = 1.9 * 1024 * 1024;   // la limite du serveur est de 2 Mo
export const IMAGE_COTE_MAX = 1280;

export type TypeSignalement = 'bug' | 'idea' | 'suggestion' | 'question';
export type Signalement = { type: TypeSignalement; titre: string; details: string; email: string; image?: Uint8Array | null };
export type Acces = { jeton: string; cle: string };

// Message déjà rédigé pour la personne : l'écran l'affiche tel quel.
export class ErreurSignalement extends Error {}

const HORS_LIGNE = 'Envoi impossible. Vérifie ta connexion, puis réessaie.';

// La place des infos (version de l'app et du système) est réservée à la fin des détails.
export function limiteDetails(infos: string): number {
  return DETAILS_MAX - infos.length - 4;
}

export function emailValide(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function corpsAvecInfos(details: string, infos: string): string {
  const texte = details.trim().slice(0, limiteDetails(infos));
  return texte ? `${texte}\n\n— ${infos}` : `— ${infos}`;
}

async function appeler(requete: typeof fetch, adresse: string, options: RequestInit, delaiMs: number): Promise<Response> {
  const abandon = new AbortController();
  const minuteur = setTimeout(() => abandon.abort(), delaiMs);
  try {
    return await requete(adresse, { ...options, signal: abandon.signal });
  } catch {
    throw new ErreurSignalement(HORS_LIGNE);
  } finally {
    clearTimeout(minuteur);
  }
}

// Envoie la capture (s'il y en a une) puis le ticket, et renvoie son numéro.
export async function envoyerSignalement(s: Signalement, infos: string, acces: Acces, requete: typeof fetch = fetch): Promise<number> {
  const titre = s.titre.trim().slice(0, TITRE_MAX);
  const email = s.email.trim();
  if (!titre) throw new ErreurSignalement('Dis-nous en deux mots de quoi il s’agit.');
  if (email && !emailValide(email)) throw new ErreurSignalement('Cette adresse e-mail n’a pas l’air complète.');

  const entetes = { apikey: acces.cle, Authorization: `Bearer ${acces.cle}` };

  let chemin: string | null = null;
  if (s.image) {
    chemin = `${acces.jeton}/${Date.now()}-${Math.random().toString(16).slice(2)}.jpg`;
    const envoi = await appeler(requete, `${API}/storage/v1/object/ticket-images/${chemin}`,
      { method: 'POST', headers: { ...entetes, 'Content-Type': 'image/jpeg', 'x-upsert': 'false' }, body: s.image as unknown as BodyInit }, 60000);
    if (!envoi.ok) throw new ErreurSignalement('L’image n’a pas pu être envoyée. Réessaie, ou envoie sans image.');
  }

  const reponse = await appeler(requete, `${API}/rest/v1/rpc/submit_ticket`, {
    method: 'POST',
    headers: { ...entetes, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_token: acces.jeton, p_kind: s.type, p_title: titre, p_body: corpsAvecInfos(s.details, infos), p_email: email, p_image: chemin }),
  }, 20000);
  const resultat: any = await reponse.json().catch(() => null);
  // Le serveur rédige ses refus en français (« Ce formulaire est fermé. », « Trop d'envois… »).
  if (!reponse.ok) throw new ErreurSignalement(resultat?.message || 'Envoi impossible pour le moment. Réessaie plus tard.');
  return Number(resultat);
}
