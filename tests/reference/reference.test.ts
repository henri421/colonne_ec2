/**
 * Le moteur courant rend les valeurs figees par le moteur N-M d'origine (reference.json),
 * a TOLERANCE pres. La tolerance couvre le changement de schema d'integration (bandes de
 * beton-ec2, cercle polygonal) ; elle est fixee par la fiche V0, lot N-M, et ne se desserre pas
 * sans y consigner pourquoi.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { casPoteaux, casSection } from './cas';

const REF = JSON.parse(readFileSync(fileURLToPath(new URL('./reference.json', import.meta.url)), 'utf8'));

/** Ecart relatif admis sur M_Rd, N_Rd et les taux (rapporte a la plus grande valeur du cas). */
// Mesure au passage sur beton-ec2 : 3e-11 sur les rectangles, 4,6e-4 sur les cercles (polygone a 64 cotes
// de meme aire que le cercle ; 256 cotes donnaient 2,4e-4 pour un calcul six fois plus lent).
// Un taux cumule l ecart de M_Rd et celui de M_Ed (K_r depend de la section) : 1e-3.
export const TOLERANCE = 1e-3;

const proche = (a: number, b: number, echelle: number): boolean => Math.abs(a - b) <= TOLERANCE * Math.max(Math.abs(b), echelle);

describe('reference N-M de section (moteur d origine)', () => {
  const courant = casSection();
  it('bornes N_Rd,max, traction, N_Rd (5.8.9)', () => {
    for (const [cle, r] of Object.entries(REF.section.sections) as [string, { Nmax: number; Nmin: number; NRdDevie: number }][]) {
      const c = courant.sections[cle];
      for (const k of ['Nmax', 'Nmin', 'NRdDevie'] as const) expect(proche(c[k], r[k], 1), `${cle} ${k} : ${c[k]} / ${r[k]}`).toBe(true);
    }
  });
  it('M_Rd en 90 points (5 sections, 2 axes, 9 efforts normaux)', () => {
    expect(courant.points.length).toBe(REF.section.points.length);
    const ecarts: string[] = [];
    REF.section.points.forEach((r: { cle: string; axe: string; N: number; M: number }, i: number) => {
      const c = courant.points[i];
      const Mmax = Math.max(...REF.section.points.filter((p: { cle: string; axe: string }) => p.cle === r.cle && p.axe === r.axe).map((p: { M: number }) => Math.abs(p.M)));
      if (!proche(c.M, r.M, Mmax)) ecarts.push(`${r.cle} ${r.axe} N=${r.N.toFixed(1)} : ${c.M} / ${r.M}`);
    });
    expect(ecarts).toEqual([]);
  });
});

describe('reference de la verification complete', () => {
  const courant = casPoteaux();
  for (const [cle, r] of Object.entries(REF.poteaux) as [string, ReturnType<typeof casPoteaux>[string]][]) {
    it(cle, () => {
      const c = courant[cle];
      expect(c.verdict).toBe(r.verdict);
      for (const axe of ['y', 'z'] as const) {
        expect(proche(c[axe].M_Rd, r[axe].M_Rd, 1), `${axe} M_Rd ${c[axe].M_Rd} / ${r[axe].M_Rd}`).toBe(true);
        expect(proche(c[axe].M_Ed, r[axe].M_Ed, 1), `${axe} M_Ed ${c[axe].M_Ed} / ${r[axe].M_Ed}`).toBe(true);
        expect(proche(c[axe].taux, r[axe].taux, 0.01), `${axe} taux`).toBe(true);
      }
      if (r.devie !== null) expect(proche(c.devie!, r.devie, 0.01)).toBe(true);
    });
  }
});
