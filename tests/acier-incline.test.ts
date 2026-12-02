// Tests d'acceptation (PLAN-acier-incline.md, T1 a T3). A ne pas modifier par l'executant.
// Option acier a branche inclinee (EN 1992-1-1 §3.2.7(2) a)), calculee par beton-ec2 v0.9.0.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  beton,
  ec2Recommande,
  fyd,
  momentResistant,
  tractionMaximale,
  verifierColonne,
  ductiliteDe,
  type DonneesColonne,
} from '../src/index';
import { COEFS } from '../app/src/annexe';
import { champsDepuisModele, donneesDepuisModele, modeleDepuisChamps, modeleParDefaut } from '../app/src/form';
import { blocEntrees } from '../app/src/vue';
import { poteau } from './fixtures';

const FYD = 500 / 1.15;
const B1 = { forme: 'rectangulaire', b: 300, h: 400, enrobageAxe: 51, nb: 2, nh: 2, phi: 16 } as const;
const CLASSE_B = { k: 1.08, epsUk: 0.05 };

describe('T1 profil et ductilite', () => {
  it('r = eps_ud / eps_uk = 0,9, coefficient source et modifiable', () => {
    const p = ec2Recommande();
    expect(p.r_eps_ud.valeur).toBe(0.9);
    expect(p.r_eps_ud.source).toMatch(/3\.2\.7\(2\)/);
    expect(COEFS).toContain('r_eps_ud');
  });

  it('ductiliteDe : eps_ud = r eps_uk, refus repris du moteur ; null pour le palier', () => {
    expect(ductiliteDe(CLASSE_B, ec2Recommande(), FYD)).toEqual({ k: 1.08, epsUk: 0.05, epsUd: 0.045 });
    expect(ductiliteDe(null, ec2Recommande(), FYD)).toBeNull();
    expect(ductiliteDe(undefined, ec2Recommande(), FYD)).toBeNull();
    expect(() => ductiliteDe({ k: 0.9, epsUk: 0.05 }, ec2Recommande(), FYD)).toThrow();
  });
});

describe('T2 resistance de la section', () => {
  const duct = { k: 1.08, epsUk: 0.05, epsUd: 0.045 };
  const b = beton(30, ec2Recommande());

  it('poteau B1, traction pure : 375 kN (SCIA : 375 kN), 350 kN au palier', () => {
    expect(tractionMaximale(B1, FYD, duct)).toBeCloseTo(-374.722, 2);
    expect(tractionMaximale(B1, FYD)).toBeCloseTo(-349.673, 2);
  });

  it('momentResistant : N_Ed = -370 kN admis avec la branche inclinee, refuse au palier', () => {
    // Pres de la traction pure, le moment resistant est petit mais pas nul (lits a des contraintes voisines).
    const pres = momentResistant(B1, b, FYD, 'y', -370, duct).M;
    expect(pres).toBeGreaterThanOrEqual(0);
    expect(pres).toBeLessThan(2);
    expect(() => momentResistant(B1, b, FYD, 'y', -370)).toThrow();
  });

  it('sans ductilite : resultats identiques a ceux d avant', () => {
    const a = momentResistant(B1, b, FYD, 'y', 29.3);
    const c = momentResistant(B1, b, FYD, 'y', 29.3, null);
    expect(c).toEqual(a);
  });
});

describe('T3 verifierColonne et interface', () => {
  it('branche inclinee : ductilite au resultat, M_Rd plus grand qu au palier', () => {
    const avec = verifierColonne(poteau({ N_Ed: 200, brancheInclinee: CLASSE_B }), ec2Recommande());
    const sans = verifierColonne(poteau({ N_Ed: 200 }), ec2Recommande());
    expect(avec.ductilite).toEqual({ k: 1.08, epsUk: 0.05, epsUd: 0.045 });
    expect(sans.ductilite).toBeNull();
    expect(avec.y.M_Rd).toBeGreaterThan(sans.y.M_Rd);
    expect(avec.y.M_Rd / sans.y.M_Rd).toBeLessThan(1.08);
  });

  it('r du profil transmis : r = 0,8 donne eps_ud = 40 permille', () => {
    const p = ec2Recommande();
    p.r_eps_ud = { valeur: 0.8, source: 'essai' };
    const r = verifierColonne(poteau({ brancheInclinee: CLASSE_B }), p);
    expect(r.ductilite?.epsUd).toBeCloseTo(0.04, 12);
  });

  it('saisie : palier par defaut ; branche inclinee avec k et eps_uk en permille', () => {
    const m = modeleParDefaut();
    expect(m.brancheAcier).toBe('horizontale');
    expect(donneesDepuisModele(m).brancheInclinee ?? null).toBeNull();
    const c = champsDepuisModele(m);
    expect([c['branche_acier'], c['k_acier'], c['eps_uk']]).toEqual(['horizontale', '1,08', '50']);
    const l = modeleDepuisChamps({ ...c, branche_acier: 'inclinee', k_acier: '1,15', eps_uk: '75' });
    if (!l.ok) throw new Error(l.message);
    expect(donneesDepuisModele(l.modele).brancheInclinee).toEqual({ k: 1.15, epsUk: 0.075 });
    expect(modeleDepuisChamps({ ...c, branche_acier: 'inclinee', k_acier: '' }).ok).toBe(false);
  });

  it('donnees de la note : la loi de l acier est dite, avec sa clause', () => {
    const m = modeleParDefaut();
    const palier = JSON.stringify(blocEntrees(m));
    expect(palier).toMatch(/3\.2\.7\(2\) b\)/);
    const incl = JSON.stringify(blocEntrees({ ...m, brancheAcier: 'inclinee' }));
    expect(incl).toMatch(/3\.2\.7\(2\) a\)/);
    expect(incl).toMatch(/1,08/);
  });

  it('pages francaise et anglaise : champs de l acier et du coefficient r', () => {
    for (const chemin of ['../app/index.html', '../app/en/index.html']) {
      const html = readFileSync(fileURLToPath(new URL(chemin, import.meta.url)), 'utf8');
      for (const champ of ['branche_acier', 'k_acier', 'eps_uk', 'coef_r_eps_ud']) expect(html).toContain(`data-champ="${champ}"`);
    }
  });
});

// Les entrees sont typees ici pour que le fichier ne compile qu'avec le nouveau champ.
const _type: Pick<DonneesColonne, 'brancheInclinee'> = { brancheInclinee: null };
void _type;
void fyd;
