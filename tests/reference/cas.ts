/**
 * Cas de reference du N-M de section et de la verification complete, figes AVANT le passage de
 * la resistance de section sur beton-ec2 (fiche V0, lot N-M). `reference.json` est ecrit par
 * `generer.ts` avec le moteur d'origine ; `reference.test.ts` compare le moteur courant.
 */
import {
  beton, compressionMaximale, ec2Recommande, fyd, momentResistant, NRdDevie, tractionMaximale, verifierColonne,
  type Axe, type Section,
} from '../../src/index';
import { poteau, SECTION_400 } from '../fixtures';

const P = ec2Recommande();

export const SECTIONS: Record<string, { section: Section; fck: number }> = {
  'carre-400-C30': { section: SECTION_400, fck: 30 },
  'rect-300x600-dissym-C30': { section: { forme: 'rectangulaire', b: 300, h: 600, enrobageAxe: 45, nb: 4, nh: 2, phi: 16 }, fck: 30 },
  'rect-250x500-C70': { section: { forme: 'rectangulaire', b: 250, h: 500, enrobageAxe: 40, nb: 3, nh: 4, phi: 25 }, fck: 70 },
  'cercle-500-C30': { section: { forme: 'circulaire', D: 500, enrobageAxe: 50, n: 8, phi: 16 }, fck: 30 },
  'cercle-400-C60': { section: { forme: 'circulaire', D: 400, enrobageAxe: 45, n: 6, phi: 20 }, fck: 60 },
};

/** Fractions de [traction max ; compression max] ou lire M_Rd. */
export const FRACTIONS = [-0.8, -0.3, 0, 0.1, 0.3, 0.5, 0.7, 0.9, 0.98];

export interface CasSection { cle: string; axe: Axe; N: number; M: number; x: number }

export function casSection(): { sections: Record<string, { Nmax: number; Nmin: number; NRdDevie: number }>; points: CasSection[] } {
  const sections: Record<string, { Nmax: number; Nmin: number; NRdDevie: number }> = {};
  const points: CasSection[] = [];
  for (const [cle, { section, fck }] of Object.entries(SECTIONS)) {
    const b = beton(fck, P);
    const f = fyd(500, P);
    const Nmax = compressionMaximale(section, b, f);
    const Nmin = tractionMaximale(section, f);
    sections[cle] = { Nmax, Nmin, NRdDevie: NRdDevie(section, b, f) };
    for (const axe of ['y', 'z'] as const) {
      for (const t of FRACTIONS) {
        const N = t < 0 ? -t * Nmin : t * Nmax;
        const r = momentResistant(section, b, f, axe, N);
        points.push({ cle, axe, N, M: r.M, x: r.x });
      }
    }
  }
  return { sections, points };
}

export const POTEAUX = {
  reference: poteau(),
  'rigidite-nominale': poteau({ methode: 'rigidite-nominale' }),
  'cercle-elance': poteau({ section: SECTIONS['cercle-500-C30'].section, l: 7000, N_Ed: 1800,
    y: { longueur: { mode: 'saisie', l0: 7000, contreventement: 'contrevente' }, moments: { origine: 'extremites', M_tete: 80, M_pied: 40 } },
    z: { longueur: { mode: 'saisie', l0: 7000, contreventement: 'contrevente' }, moments: { origine: 'extremites', M_tete: 10, M_pied: 10 } } }),
  'dissym-C70': poteau({ section: SECTIONS['rect-250x500-C70'].section, fck: 70, N_Ed: 2500 }),
} as const;

export function casPoteaux(): Record<string, { verdict: string; N_Rd_max: number; y: { M_Ed: number; M_Rd: number; taux: number }; z: { M_Ed: number; M_Rd: number; taux: number }; devie: number | null }> {
  const r: ReturnType<typeof casPoteaux> = {};
  for (const [cle, d] of Object.entries(POTEAUX)) {
    const v = verifierColonne(d, P);
    r[cle] = {
      verdict: v.verdict, N_Rd_max: v.N_Rd_max,
      y: { M_Ed: v.y.M_Ed, M_Rd: v.y.M_Rd, taux: v.y.taux },
      z: { M_Ed: v.z.M_Ed, M_Rd: v.z.M_Rd, taux: v.z.taux },
      devie: v.devie.taux,
    };
  }
  return r;
}
