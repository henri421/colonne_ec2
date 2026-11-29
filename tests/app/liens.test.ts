import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { nEdDepuisActions, phraseDuLien, sortiesDuPoteau } from '../../app/src/liens';

/** Combinaisons EN 1990 A1, valeurs recommandees : gamma_G = 1,35, gamma_Q = 1,5, psi_0 (A) = 0,7, psi_0 (neige) = 0,5. */
describe('charges recues par action (fiche V0, T8)', () => {
  it('G + Q : N_Ed = 1,35 G + 1,5 Q', () => {
    expect(nEdDepuisActions({ G: 100, Q_A: 40 }).NEd).toBeCloseTo(195, 9);
  });

  it('G + Q + neige : la plus defavorable des deux dominantes', () => {
    // Q dominante : 135 + 60 + 1,5 x 0,5 x 10 = 202,5 ; neige dominante : 135 + 15 + 1,5 x 0,7 x 40 = 192.
    const r = nEdDepuisActions({ G: 100, Q_A: 40, S: 10 });
    expect(r.NEd).toBeCloseTo(202.5, 9);
    expect(r.formule).toMatch(/Q_A/);
  });

  it('rien recu : N_Ed nul', () => {
    expect(nEdDepuisActions({}).NEd).toBe(0);
  });

  it('phrase de provenance et effort en pied republie', () => {
    expect(phraseDuLien(195, '1,35 G + 1,5 Q_A', ['P1 › Poutre › Feuille 1 › Réaction appui A2'])).toMatch(/reçu de : P1 › Poutre/);
    expect(sortiesDuPoteau(null)).toEqual([]);
    expect(sortiesDuPoteau({ G: 100, Q_A: 40 })[0]).toMatchObject({ cle: 'N_pied', unite: 'kN', parAction: { G: 100, Q_A: 40 } });
  });

  it('la barre recoit les charges en tete et publie l effort en pied', () => {
    const m = readFileSync(new URL('../../app/src/main.ts', import.meta.url), 'utf8');
    expect(m).toMatch(/groupes: \[\{ cle: GROUPE_TETE/);
    expect(m).toMatch(/appliquerLien:/);
    expect(m).toMatch(/sorties: \(\) => sortiesDuPoteau/);
    for (const page of ['app/index.html', 'app/en/index.html']) {
      expect(readFileSync(new URL(`../../${page}`, import.meta.url), 'utf8')).toContain('data-role="lien-ned"');
    }
  });
});
