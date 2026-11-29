/**
 * Classeur Excel (fiche 11.3, T5/T6), mode « valeurs » : le classeur dit la
 * meme chose que le noyau sur chaque branche (courbure nominale, rigidite
 * nominale, second ordre negligeable, charges transversales, section
 * circulaire, flexion deviee, poteau instable, non conforme), respecte le
 * gabarit commun, et sort entierement en anglais en langue anglaise.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { classeurDeCalcul, constatsAffichage, definirLangue, ecartsDeConcordance, verifierGabaritXlsx, type CartoucheXlsx, type ClasseurCalcul } from 'aedificium-ui';
import { classeurColonne, ec2Recommande, verifierColonne, type DonneesColonne, type ResultatColonne } from '../src/index';
import { classeurDuCalcul, fichierExcel } from '../app/src/excel';
import { donneesDepuisModele, modeleParDefaut, type ModeleSaisie } from '../app/src/form';
import { poteau } from './fixtures';

const P = ec2Recommande();
const CARTOUCHE: CartoucheXlsx = {
  titre: 'Poteaux en béton armé',
  projet: 'Essai',
  element: 'Poteau P1',
  outil: 'colonne-ec2',
  version: '0.0.0 (test)',
  norme: 'EN 1992-1-1:2004',
  date: '2026-11-29',
};

afterEach(() => definirLangue('fr'));

/** Modeles de l'app : tous les chemins du noyau y sont couverts. */
function modeles(): Array<[string, ModeleSaisie]> {
  const d = modeleParDefaut();
  return [
    ['defaut, courbure nominale', d],
    ['rigidite nominale', { ...d, methode: 'rigidite-nominale' }],
    ['section circulaire', { ...d, forme: 'circulaire' }],
    ['encastrement, souplesse, non contrevente', { ...d, y: { ...d.y, tete: 'encastre', pied: 'souple', kPied: 0.05 }, z: { ...d.z, contreventement: 'non-contrevente', pied: 'encastre' } }],
    ['charges transversales, second ordre negligeable', { ...d, NEd: 300, phiInf: 1.5, y: { ...d.y, origine: 'transversales', distribution: 'triangulaire', M0: 200 }, z: { ...d.z, origine: 'transversales', distribution: 'constante', M0: 5 } }],
    ['flexion deviee calculee', { ...d, y: { ...d.y, Mtete: 40, Mpied: 40 }, z: { ...d.z, Mtete: 40, Mpied: 40 } }],
    ['l_0 saisi, rigidite nominale', { ...d, methode: 'rigidite-nominale', y: { ...d.y, l0Mode: 'saisie', l0: 6 } }],
    ['beton C70', { ...d, fck: 70 }],
  ];
}

/** Poteau elance, l_0 = l, moments d'extremite (contrevente). */
function elance(l: number, methode: DonneesColonne['methode'], zM = 20, yM = 60, N_Ed = 1500): DonneesColonne {
  const lo = { mode: 'saisie' as const, l0: l, contreventement: 'contrevente' as const };
  return poteau({
    l,
    methode,
    N_Ed,
    y: { longueur: lo, moments: { origine: 'extremites', M_tete: yM, M_pied: yM === 60 ? -30 : yM } },
    z: { longueur: lo, moments: { origine: 'extremites', M_tete: zM, M_pied: zM } },
  });
}

const CAS_NOYAU: Array<[string, DonneesColonne]> = [
  ['poteau de reference (second ordre negligeable)', poteau()],
  ['courbure nominale, non conforme', elance(8000, 'courbure-nominale')],
  ['rigidite nominale, conforme', elance(8000, 'rigidite-nominale')],
  ['poteau instable (rigidite nominale)', elance(10000, 'rigidite-nominale')],
  ['flexion deviee dispensee', elance(4000, 'rigidite-nominale', 0, 200, 1000)],
];

function toutesLesCharges(): Array<[string, DonneesColonne]> {
  return [...CAS_NOYAU, ...modeles().map(([nom, m]): [string, DonneesColonne] => [nom, donneesDepuisModele(m)])];
}

describe('concordance du classeur avec le noyau', () => {
  for (const [nom, d] of toutesLesCharges()) {
    it(nom, () => {
      const r = verifierColonne(d, P);
      const c = classeurColonne(d, r, P, CARTOUCHE);
      expect(ecartsDeConcordance(c)).toEqual([]);
      expect(verifierGabaritXlsx(classeurDeCalcul(c))).toEqual([]);
    });
  }
});

/** Valeur figee d'une ligne de calcul, par nom. */
function valeur(c: ClasseurCalcul, nom: string): number | undefined {
  for (const g of c.calcul) for (const l of g.lignes) if (l.nom === nom) return l.valeur;
  return undefined;
}

describe('valeurs figees egales au noyau', () => {
  it('courbure nominale', () => {
    const d = elance(8000, 'courbure-nominale');
    const r = verifierColonne(d, P);
    const c = classeurColonne(d, r, P, CARTOUCHE);
    expect(r.y.courbure).not.toBeNull();
    for (const ax of ['y', 'z'] as const) {
      const q = r[ax];
      expect(valeur(c, `l_0_${ax}`)).toBe(q.l0);
      expect(valeur(c, `e_i_${ax}`)).toBe(q.e_i);
      expect(valeur(c, `e_0_${ax}`)).toBe(q.e_0);
      expect(valeur(c, `M_0Ed_${ax}`)).toBe(q.M_0Ed);
      if (q.courbure !== null) {
        expect(valeur(c, `e_2_${ax}`)).toBe(q.courbure.e_2);
        expect(valeur(c, `M_2_${ax}`)).toBeCloseTo(q.courbure.M_2, 9);
      }
      expect(valeur(c, `M_Ed_${ax}`)).toBe(q.M_Ed);
      expect(valeur(c, `M_Rd_${ax}`)).toBe(q.M_Rd);
    }
    expect(valeur(c, 'N_Rd_max')).toBe(r.N_Rd_max);
  });

  it('rigidite nominale et P-delta', () => {
    const d = elance(8000, 'rigidite-nominale');
    const r = verifierColonne(d, P);
    const c = classeurColonne(d, r, P, CARTOUCHE);
    expect(r.y.rigidite).not.toBeNull();
    expect(r.y.pDelta).not.toBeNull();
    for (const ax of ['y', 'z'] as const) {
      const q = r[ax];
      if (q.rigidite !== null) {
        expect(valeur(c, `EI_${ax}`)).toBe(q.rigidite.EI);
        expect(valeur(c, `beta_${ax}`)).toBe(q.rigidite.beta);
      }
      if (q.pDelta !== null) expect(valeur(c, `M_max_${ax}`)).toBe(q.pDelta.M_max);
    }
  });

  it('la resistance de section vient du moteur beton (M_Rd du noyau)', () => {
    const r = verifierColonne(poteau(), P);
    const c = classeurColonne(poteau(), r, P, CARTOUCHE);
    expect(c.verifications.slice(0, 2).map((v) => [v.nom, v.valeurResistance])).toEqual([
      ['Flexion autour de y', r.y.M_Rd],
      ['Flexion autour de z', r.z.M_Rd],
    ]);
  });
});

describe('contenu du classeur', () => {
  it('une verification par direction, plus la flexion deviee quand elle est calculee', () => {
    const d = modeleParDefaut();
    const dev: ResultatColonne = verifierColonne(donneesDepuisModele({ ...d, y: { ...d.y, Mtete: 40, Mpied: 40 }, z: { ...d.z, Mtete: 40, Mpied: 40 } }), P);
    expect(dev.devie.taux).not.toBeNull();
    const c = classeurColonne(donneesDepuisModele({ ...d, y: { ...d.y, Mtete: 40, Mpied: 40 }, z: { ...d.z, Mtete: 40, Mpied: 40 } }), dev, P, CARTOUCHE);
    expect(c.verifications.map((v) => v.nom)).toEqual(['Flexion autour de y', 'Flexion autour de z', 'Flexion déviée']);
    const dispensee = elance(4000, 'rigidite-nominale', 0, 200, 1000);
    const rd = verifierColonne(dispensee, P);
    expect(rd.devie.dispense).toBe(true);
    const simple = classeurColonne(dispensee, rd, P, CARTOUCHE);
    expect(simple.verifications.map((v) => v.nom)).toEqual(['Flexion autour de y', 'Flexion autour de z']);
  });

  it('poteau instable : pas de verification dans la direction instable, donnees conservees', () => {
    const [, d] = CAS_NOYAU[3];
    const r = verifierColonne(d, P);
    expect(r.verdict).toBe('instable');
    expect(r.y.instable && r.z.instable).toBe(true);
    const c = classeurColonne(d, r, P, CARTOUCHE);
    expect(c.verifications).toEqual([]);
    expect(c.donnees.length).toBeGreaterThan(0);
  });

  it('un cas non conforme porte un taux superieur a 1', () => {
    const [, d] = CAS_NOYAU[1];
    const r = verifierColonne(d, P);
    expect(r.verdict).toBe('non-conforme');
    const c = classeurColonne(d, r, P, CARTOUCHE);
    expect(c.verifications.some((v) => v.valeurSollicitation > v.valeurResistance)).toBe(true);
  });
});

describe('classeur de l\'app, en francais et en anglais', () => {
  const infos = { titre: 'Poteaux en béton armé', projet: 'Essai', element: '', date: '2026-11-29' };
  const textes = (c: ClasseurCalcul): string[] => [
    ...c.donnees.flatMap((g) => [g.titre, ...g.lignes.flatMap((l) => [l.grandeur, l.source ?? '', typeof l.valeur === 'string' ? l.valeur : ''])]),
    ...c.calcul.flatMap((g) => [g.titre, ...g.lignes.flatMap((l) => [l.grandeur, l.clause ?? ''])]),
    ...c.verifications.flatMap((v) => [v.nom, v.clause ?? '']),
  ];

  for (const [nom, m] of modeles()) {
    it(`${nom}`, () => {
      const r = verifierColonne(donneesDepuisModele(m), P);
      const fr = classeurDuCalcul(P, m, r, infos);
      expect(ecartsDeConcordance(fr)).toEqual([]);
      expect(verifierGabaritXlsx(classeurDeCalcul(fr))).toEqual([]);
      expect(fichierExcel(fr).nom).toMatch(/^colonne-ec2_.*\.xlsx$/);

      definirLangue('en');
      const en = classeurDuCalcul(P, m, r, { ...infos, titre: 'Reinforced concrete columns' });
      expect(ecartsDeConcordance(en)).toEqual([]);
      expect(verifierGabaritXlsx(classeurDeCalcul(en))).toEqual([]);
      // Aucun reste de francais, et chaque titre de groupe differe du francais.
      const constats = textes(en)
        .filter((t) => t !== '')
        .flatMap((t) => constatsAffichage(t, { langue: 'en' }).map((c) => `${t} : ${c}`))
        // Symboles en clair dans une cellule (K_r, N_Ed) et « P-delta » : voulus dans un classeur.
        .filter((c) => !c.includes('virgule decimale') && !c.includes('« _ » affiche') && !c.includes('nom de lettre grecque : « P-delta'));
      expect(constats).toEqual([]);
      expect(en.donnees.map((g) => g.titre)).not.toEqual(fr.donnees.map((g) => g.titre));
      expect(en.calcul.map((g) => g.titre)).not.toEqual(fr.calcul.map((g) => g.titre));
      expect(en.cartouche.element).not.toBe(fr.cartouche.element);
      // Les nombres ne changent pas avec la langue.
      expect(en.calcul.map((g) => g.lignes.map((l) => l.valeur))).toEqual(fr.calcul.map((g) => g.lignes.map((l) => l.valeur)));
    });
  }
});
