/**
 * Charges recues d'autres feuilles du projet (fiche V0, T8) : un poteau porte par des poutres.
 *
 * Les reactions arrivent par action (G, Q…), non combinees. Le poteau les combine avec le moteur
 * d'actions commun (EN 1990:2002, annexe A1, valeurs recommandees, expression 6.10) et retient
 * la plus grande compression ELU STR. Il republie ensuite l'effort par action pour la semelle.
 */
import { langueCourante, versCombinaisons, type ParAction, type SortiePubliee } from 'aedificium-ui';
import { OPTIONS_PAR_DEFAUT, combinerEffets, en1990Recommande, enveloppes, formuleLisible, genererCombinaisons } from 'combinaisons-actions';

/** Cle du groupe de charges recu en tete du poteau. */
export const GROUPE_TETE = 'N_tete';

/** N_Ed de calcul (kN) et la combinaison qui le donne, depuis les charges par action. */
export function nEdDepuisActions(v: ParAction): { NEd: number; formule: string } {
  const { actions, effets } = versCombinaisons(v);
  if (actions.length === 0) return { NEd: 0, formule: '0' };
  const options = { ...OPTIONS_PAR_DEFAUT, equ: false, els: false };
  const combis = genererCombinaisons(actions as Parameters<typeof genererCombinaisons>[0], options, en1990Recommande());
  const env = enveloppes(combinerEffets(combis, effets, 1), 1).find((e) => e.famille === 'ELU-STR');
  const max = env?.max[0];
  if (!max) throw new Error('Aucune combinaison ELU STR pour les charges reçues.');
  const c = combis.find((k) => k.famille === max.famille && k.numero === max.numero)!;
  return { NEd: max.valeur, formule: formuleLisible(c, (id) => id) };
}

/** Phrase affichee sous le champ N_Ed quand il vient d'un lien. */
export function phraseDuLien(NEd: number, formule: string, provenance: string[]): string {
  const n = NEd.toLocaleString(langueCourante() === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits: 1 });
  return langueCourante() === 'en'
    ? `N_Ed = ${formule} = ${n} kN (EN 1990 A1, recommended values, 6.10), from: ${provenance.join(' + ')}.`
    : `N_Ed = ${formule} = ${n} kN (EN 1990 A1, valeurs recommandées, 6.10), reçu de : ${provenance.join(' + ')}.`;
}

/** Effort en pied republie pour la semelle : les charges recues, par action (sans le poids propre du poteau). */
export function sortiesDuPoteau(recu: ParAction | null): SortiePubliee[] {
  if (recu === null) return [];
  return [{
    cle: 'N_pied',
    libelle: langueCourante() === 'en' ? 'Axial force at the foot (column self-weight excluded)' : 'Effort normal en pied (hors poids propre du poteau)',
    unite: 'kN',
    parAction: { ...recu } as Record<string, number>,
  }];
}
