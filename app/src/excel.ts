/**
 * Classeur Excel du calcul courant (fiche 11.3). Module PUR : la description
 * vient du noyau (`classeurColonne`), la mise en page d'aedificium-ui ; ici,
 * seulement le cartouche et la traduction des libelles du noyau.
 */

import { classeurDeCalcul, nomDeFichierXlsx, type CartoucheXlsx, type ClasseurCalcul } from 'aedificium-ui';
import { classeurColonne, type ProfilEc2, type ResultatColonne } from '../../src/index';
import { donneesDepuisModele, type ModeleSaisie } from './form';
import { nomDuPoteau } from './note';
import { phraseClasseur as t } from './textes';
import { VERSION_OUTIL } from './version';

export const TYPE_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Classeur traduit dans la langue courante (les libelles du noyau sont en francais). */
export function classeurDuCalcul(
  profil: ProfilEc2,
  m: ModeleSaisie,
  r: ResultatColonne,
  infos: { titre: string; projet: string; element: string; date: string }
): ClasseurCalcul {
  const cartouche: CartoucheXlsx = {
    titre: infos.titre,
    projet: infos.projet,
    element: infos.element.trim() === '' ? nomDuPoteau(m) : infos.element,
    outil: 'colonne-ec2',
    version: VERSION_OUTIL,
    norme: 'EN 1992-1-1:2004',
    date: infos.date,
  };
  const c = classeurColonne(donneesDepuisModele(m), r, profil, cartouche);
  const o = (x: string | undefined): string | undefined => (x === undefined ? x : t(x));
  return {
    ...c,
    donnees: c.donnees.map((g) => ({
      titre: t(g.titre),
      lignes: g.lignes.map((l) => ({ ...l, grandeur: t(l.grandeur), source: o(l.source), valeur: typeof l.valeur === 'string' ? t(l.valeur) : l.valeur })),
    })),
    calcul: c.calcul.map((g) => ({ titre: t(g.titre), lignes: g.lignes.map((l) => ({ ...l, grandeur: t(l.grandeur), clause: o(l.clause) })) })),
    verifications: c.verifications.map((v) => ({ ...v, nom: t(v.nom), clause: o(v.clause) })),
  };
}

/** Octets et nom du fichier. */
export function fichierExcel(c: ClasseurCalcul): { nom: string; octets: Uint8Array } {
  return {
    nom: nomDeFichierXlsx('colonne-ec2', c.cartouche.element, 'EC2', c.cartouche.date),
    octets: classeurDeCalcul(c),
  };
}
