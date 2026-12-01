// Validation sur une note SCIA Engineer (poteau B1, EN 1992-1-1 avec annexe luxembourgeoise), 01/12/2026.
// Voir docs/validation/poteau-scia-b1.md. Valeurs de SCIA relevees dans sa note (hors depot).
import { describe, expect, it } from 'vitest';
import { verifierColonne, type DonneesColonne } from '../src/index';
import { ec2Lu } from '../app/src/annexe';

const b1: DonneesColonne = {
  // 300 (y) x 400 (z), 4 HA16 a 51 mm des bords (c_nom 35 + etrier 8 + 8), C30/37, B500.
  section: { forme: 'rectangulaire', b: 300, h: 400, enrobageAxe: 51, nb: 2, nh: 2, phi: 16 },
  fck: 30, fyk: 500, l: 3600, N_Ed: 29.3,
  y: { longueur: { mode: 'saisie', l0: 7210, contreventement: 'non-contrevente' }, moments: { origine: 'extremites', M_tete: 0, M_pied: 0 } },
  z: { longueur: { mode: 'saisie', l0: 7210, contreventement: 'non-contrevente' }, moments: { origine: 'extremites', M_tete: 0, M_pied: 0 } },
  phi_inf: 2, rapportQuasiPermanent: 0.6, m: 1, methode: 'courbure-nominale',
};
const r = verifierColonne(b1, ec2Lu());
const ecart = (x: number, ref: number): number => Math.abs(x - ref) / ref;

describe('poteau B1 de SCIA (AN-LU, alpha_cc = 0,85)', () => {
  it('compression centree : 2 348 kN, a la main 17 x (120 000 - 804) + 804 x 400 (epsilon_c2 = 2 pour mille) ; SCIA 2 390 (section brute, acier a f_yd)', () => {
    expect(ecart(r.N_Rd_max, (17 * (120000 - 804.25) + 804.25 * 400) / 1000)).toBeLessThan(2e-3);
    expect(ecart(r.N_Rd_max, 2390)).toBeLessThan(0.02);
  });
  it('M_Rd sous N = 29,3 kN : 62,7 et 45,5 kN.m ; SCIA environ 65 et 46 (lus sur son diagramme)', () => {
    expect(r.y.M_Rd).toBeCloseTo(62.7, 0);
    expect(r.z.M_Rd).toBeCloseTo(45.5, 0);
    expect(ecart(r.y.M_Rd, 65)).toBeLessThan(0.05);
    expect(ecart(r.z.M_Rd, 46)).toBeLessThan(0.03);
  });
  it('second ordre negligeable dans les deux sens (lambda 62,4 et 83,3 < lambda_lim)', () => {
    expect(r.y.lambda).toBeCloseTo(62.44, 1);
    expect(r.z.lambda).toBeCloseTo(83.25, 1);
    expect(r.y.negligeable && r.z.negligeable).toBe(true);
  });
  it('excentricite minimale e_0 = 20 mm appliquee (6.1(4)) : M_Ed = 0,586 kN.m ; SCIA l omet (N < 0,1 f_cd A_c, regle propre au logiciel)', () => {
    expect(r.y.M_Ed).toBeCloseTo(29.3 * 0.02, 6);
    expect(r.z.M_Ed).toBeCloseTo(29.3 * 0.02, 6);
    expect(r.verdict).toBe('conforme');
  });
});
