// Tests d'acceptation (PLAN-dispositions-9-5.md, T2 a T4). A ne pas modifier par l'executant.
// Dispositions constructives des poteaux (EN 1992-1-1 §9.5), calculees par le moteur beton-ec2.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { dispositionsPoteau } from 'beton-ec2';
import { ec2Recommande, fyd, verifierColonne, type DonneesColonne, type ProfilEc2 } from '../src/index';
import { COEFS, ec2Lu } from '../app/src/annexe';
import { champsDepuisModele, donneesDepuisModele, modeleDepuisChamps, modeleParDefaut } from '../app/src/form';
import { blocs } from '../app/src/vue';
import { verificationsDeLaNote } from '../app/src/note';
import { poteau } from './fixtures';

const CLES_95 = ['phi_min_long', 'k_As_N', 'rho_min', 'rho_max', 'rho_max_recouvrement', 'k_sclt', 's_clt_abs'] as const;

/** Poteau B1 de la note SCIA (voir tests/validation-scia-poteau-b1.test.ts). */
const b1 = (cadres: DonneesColonne['cadres']): DonneesColonne => ({
  section: { forme: 'rectangulaire', b: 300, h: 400, enrobageAxe: 51, nb: 2, nh: 2, phi: 16 },
  fck: 30,
  fyk: 500,
  l: 3600,
  N_Ed: 29.3,
  y: { longueur: { mode: 'saisie', l0: 7210, contreventement: 'non-contrevente' }, moments: { origine: 'extremites', M_tete: 0, M_pied: 0 } },
  z: { longueur: { mode: 'saisie', l0: 7210, contreventement: 'non-contrevente' }, moments: { origine: 'extremites', M_tete: 0, M_pied: 0 } },
  phi_inf: 2,
  rapportQuasiPermanent: 0.6,
  m: 1,
  methode: 'courbure-nominale',
  cadres,
});

describe('T2 profil : parametres du §9.5', () => {
  it('valeurs recommandees, chacune avec sa clause', () => {
    const p = ec2Recommande();
    expect(CLES_95.map((k) => p[k].valeur)).toEqual([8, 0.1, 0.002, 0.04, 0.08, 20, 400]);
    expect(p.phi_min_long.source).toMatch(/9\.5\.2\(1\)/);
    expect(p.k_As_N.source).toMatch(/9\.5\.2\(2\)/);
    expect(p.rho_min.source).toMatch(/9\.5\.2\(2\)/);
    expect(p.rho_max.source).toMatch(/9\.5\.2\(3\)/);
    expect(p.rho_max_recouvrement.source).toMatch(/9\.5\.2\(3\)/);
    expect(p.k_sclt.source).toMatch(/9\.5\.3\(3\)/);
    expect(p.s_clt_abs.source).toMatch(/9\.5\.3\(3\)/);
  });

  it('les sept parametres sont des coefficients modifiables de l annexe', () => {
    for (const k of CLES_95) expect(COEFS).toContain(k);
  });

  it('Luxembourg : phi_min = 12 mm et k = 15, valeurs presumees de la table commune', () => {
    const lu = ec2Lu();
    expect(lu.phi_min_long.valeur).toBe(12);
    expect(lu.k_sclt.valeur).toBe(15);
    expect(lu.phi_min_long.source).toMatch(/AN-LU.*9\.5\.2\(1\) : valeur présumée/);
    expect(lu.s_clt_abs.valeur).toBe(400);
  });
});

describe('T3 verifierColonne : dispositions du §9.5', () => {
  it('resultat identique a un appel direct du moteur, parametres pris dans le profil', () => {
    const profil: ProfilEc2 = { ...ec2Recommande() };
    const valeurs = [10, 0.12, 0.003, 0.05, 0.09, 18, 350];
    CLES_95.forEach((k, i) => (profil[k] = { valeur: valeurs[i], source: 'essai' }));
    const r = verifierColonne(poteau({ cadres: { phi: 8, s: 240 } }), profil);
    const attendu = dispositionsPoteau(
      {
        geometrie: { forme: 'rectangulaire', b: 400, h: 400, nb: 3, nh: 3, dPrime: 50 },
        phiLong: 20,
        NEd: 1500,
        fyd: fyd(500, profil),
        cadres: { phi: 8, s: 240 },
      },
      { phiMinLong: 10, coefNEd: 0.12, rhoMin: 0.003, rhoMax: 0.05, rhoMaxRecouvrement: 0.09, kSclt: 18, sCltAbsolu: 350 },
    );
    expect(r.dispositions).toEqual(attendu);
  });

  it('section circulaire transmise au moteur', () => {
    const d = poteau({ section: { forme: 'circulaire', D: 450, enrobageAxe: 50, n: 8, phi: 20 }, cadres: null });
    const r = verifierColonne(d, ec2Recommande());
    expect(r.dispositions.Ac).toBeCloseTo((Math.PI * 450 * 450) / 4, 6);
    expect(r.dispositions.nBarres).toBe(8);
    expect(r.dispositions.distanceMaxAuMaintenu).toBeNull();
  });

  it('poteau B1 au Luxembourg : cadres a 250 mm refuses (s_cl,tmax = 240 mm, valeur de SCIA)', () => {
    const r = verifierColonne(b1({ phi: 8, s: 250 }), ec2Lu());
    expect(r.dispositions.AsMin).toBeCloseTo(240, 6);
    expect(r.dispositions.sCltMax).toBeCloseTo(240, 9);
    expect(r.dispositions.ok).toBe(false);
    expect(r.dispositions.violations.some((v) => v.startsWith('9.5.3(3)'))).toBe(true);
    expect(verifierColonne(b1({ phi: 8, s: 240 }), ec2Lu()).dispositions.ok).toBe(true);
  });

  it('les dispositions ne changent ni le verdict ni le motif de la verification de resistance', () => {
    const mauvais = verifierColonne(b1({ phi: 8, s: 400 }), ec2Lu());
    const sans = verifierColonne(b1(null), ec2Lu());
    expect(mauvais.dispositions.ok).toBe(false);
    expect(mauvais.verdict).toBe('conforme');
    expect(mauvais.verdict).toBe(sans.verdict);
    expect(mauvais.motif).toBe(sans.motif);
  });

  it('cadres absents (champ omis ou null) : 9.5.3(1) et 9.5.3(3) non verifies, et dit', () => {
    const { cadres: _, ...sansChamp } = b1(null);
    for (const d of [b1(null), sansChamp as DonneesColonne]) {
      const r = verifierColonne(d, ec2Recommande());
      expect(r.dispositions.constats.map((c) => c.article)).not.toContain('9.5.3(3)');
      expect(r.dispositions.avertissements.some((a) => a.includes('9.5.3(3)'))).toBe(true);
    }
  });
});

describe('T4 interface : saisie des cadres, affichage, note', () => {
  it('par defaut : cadres HA8 a 240 mm, relus depuis les champs', () => {
    const m = modeleParDefaut();
    expect([m.phiCadre, m.sCadre]).toEqual([8, 240]);
    const c = champsDepuisModele(m);
    expect([c['phi_cadre'], c['s_cadre']]).toEqual(['8', '240']);
    const l = modeleDepuisChamps({ ...c, phi_cadre: '10', s_cadre: '200' });
    if (!l.ok) throw new Error(l.message);
    expect(donneesDepuisModele(l.modele).cadres).toEqual({ phi: 10, s: 200 });
  });

  it('deux champs vides : cadres non saisis ; un seul vide : saisie refusee', () => {
    const c = champsDepuisModele(modeleParDefaut());
    const vide = modeleDepuisChamps({ ...c, phi_cadre: '', s_cadre: '' });
    if (!vide.ok) throw new Error(vide.message);
    expect([vide.modele.phiCadre, vide.modele.sCadre]).toEqual([null, null]);
    expect(donneesDepuisModele(vide.modele).cadres).toBeNull();
    expect(champsDepuisModele(vide.modele)['s_cadre']).toBe('');
    expect(modeleDepuisChamps({ ...c, phi_cadre: '8', s_cadre: '' }).ok).toBe(false);
    expect(modeleDepuisChamps({ ...c, phi_cadre: '', s_cadre: '200' }).ok).toBe(false);
  });

  it('ecran : bloc des dispositions en dernier, une ligne par constat, avec la clause', () => {
    const r = verifierColonne(b1({ phi: 8, s: 250 }), ec2Lu());
    const bs = blocs(r);
    expect(bs).toHaveLength(7);
    const d = bs[6];
    expect(d.titre).toMatch(/9\.5/);
    expect(d.lignes).toHaveLength(r.dispositions.constats.length);
    const texte = JSON.stringify(d);
    for (const a of ['9.5.1', '9.5.2(1)', '9.5.2(2)', '9.5.2(3)', '9.5.2(4)', '9.5.3(1)', '9.5.3(3)']) expect(texte).toContain(a);
    expect(texte).toContain('240');
  });

  it('note : une verification sans taux par constat, jugee sur ok', () => {
    const r = verifierColonne(b1({ phi: 8, s: 250 }), ec2Lu());
    const v = verificationsDeLaNote(r).filter((x) => /9\.5/.test(x.clause ?? ''));
    expect(v).toHaveLength(r.dispositions.constats.length);
    expect(v.every((x) => x.taux === null)).toBe(true);
    expect(v.filter((x) => !x.ok)).toHaveLength(1);
  });

  it('pages francaise et anglaise : champs des cadres et des sept parametres', () => {
    for (const chemin of ['../app/index.html', '../app/en/index.html']) {
      const html = readFileSync(fileURLToPath(new URL(chemin, import.meta.url)), 'utf8');
      for (const champ of ['phi_cadre', 's_cadre', ...CLES_95.map((k) => `coef_${k}`)]) {
        expect(html).toContain(`data-champ="${champ}"`);
      }
    }
  });
});
