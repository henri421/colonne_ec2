/**
 * Description du calcul pour le classeur Excel commun (fiche 11.3, T5/T6) :
 * les saisies, les formules en syntaxe Excel avec noms definis, et les
 * valeurs du noyau a mettre en cache. La mise en page est celle
 * d'aedificium-ui (`classeurDeCalcul`) ; ce module ne fournit que des donnees.
 *
 * Mode « valeurs » : les resultats intermediaires du noyau (longueur efficace,
 * second ordre, P-delta, moment resistant de section, flexion deviee) sont
 * des VALEURS FIGEES, sans formule ; seules les grandeurs d'un calcul ferme
 * evident y sont en formules (sections, f_cd, n, omega, lambda, lambda_lim...),
 * et les verifications renvoient aux noms (M_Ed, M_Rd). Le classeur
 * verrouille donc ses donnees : elles decrivent le cas calcule.
 *
 * Import de TYPES seulement : le noyau reste sans dependance a l'execution,
 * hors les fonctions pures du noyau lui-meme.
 * Unites : mm, kN, kN.m, MPa.
 */

import type { CartoucheXlsx, ClasseurCalcul, GroupeXlsx, LigneCalculXlsx, LigneDonneeXlsx, VerificationXlsx } from 'aedificium-ui';
import type { DonneesColonne, DonneesDirection, Maintien, ResultatColonne, ResultatDirection } from './domaines/resultat';
import { beton, fyd } from './materiaux/materiaux';
import type { ProfilEc2, ValeurSourcee } from './norms/profil';
import { aireAcier, aireBeton } from './section/geometrie';

/** Plus petit nombre de decimales (0 a 4) qui ecrit la valeur sans la deformer. */
function decimalesDe(v: number): number {
  for (let d = 0; d < 4; d++) if (Math.abs(Number(v.toFixed(d)) - v) < 1e-9) return d;
  return 4;
}

/** Source abregee a sa clause (derniere partie) : la colonne Source est etroite. */
function court(s: ValeurSourcee): string {
  const parties = s.source.split(', ');
  return parties[parties.length - 1];
}

const donnee = (grandeur: string, symbole: string, nom: string, valeur: number, unite: string, source?: string, decimales?: number): LigneDonneeXlsx => ({
  grandeur, symbole, nom, valeur, unite, decimales: decimales ?? decimalesDe(valeur), source,
});
const coef = (grandeur: string, symbole: string, nom: string, v: ValeurSourcee): LigneDonneeXlsx => donnee(grandeur, symbole, nom, v.valeur, '-', court(v), 4);
const texte = (grandeur: string, valeur: string, source?: string): LigneDonneeXlsx => ({ grandeur, symbole: '', valeur, unite: '', source });
/** Ligne en formule. */
const ligne = (grandeur: string, symbole: string, nom: string, formule: string, valeur: number, unite: string, clause?: string, decimales?: number): LigneCalculXlsx => ({
  grandeur, symbole, nom, formule, valeur, unite, clause, decimales,
});
/** Valeur figee du noyau : pas de formule. */
const figee = (grandeur: string, symbole: string, nom: string, valeur: number, unite: string, clause?: string, decimales?: number): LigneCalculXlsx => ({
  grandeur, symbole, nom, valeur, unite, clause, decimales,
});

const MAINTIENS: Record<Maintien['mode'], string> = { encastre: 'encastré', articule: 'articulé', souple: 'souple' };
const DISTRIBUTIONS = { constante: 'constante', parabolique: 'parabolique', triangulaire: 'triangulaire' } as const;

/** Donnees d'une direction : longueur efficace et moments du premier ordre. */
function donneesDirection(ax: 'y' | 'z', dd: DonneesDirection): LigneDonneeXlsx[] {
  const L: LigneDonneeXlsx[] = [texte(`Contreventement (${ax})`, dd.longueur.contreventement === 'contrevente' ? 'contreventé' : 'non contreventé')];
  if (dd.longueur.mode === 'saisie') {
    L.push(donnee(`Longueur efficace saisie (${ax})`, `l_0 (${ax})`, `l_0_saisie_${ax}`, dd.longueur.l0, 'mm'));
  } else {
    L.push(texte(`Maintien en tête (${ax})`, MAINTIENS[dd.longueur.tete.mode]));
    if (dd.longueur.tete.mode === 'souple') L.push(donnee(`Souplesse relative en tête (${ax})`, `k (${ax})`, `k_tete_${ax}`, dd.longueur.tete.k, '-'));
    L.push(texte(`Maintien en pied (${ax})`, MAINTIENS[dd.longueur.pied.mode]));
    if (dd.longueur.pied.mode === 'souple') L.push(donnee(`Souplesse relative en pied (${ax})`, `k (${ax})`, `k_pied_${ax}`, dd.longueur.pied.k, '-'));
  }
  if (dd.moments.origine === 'extremites') {
    L.push(
      donnee(`Moment de tête (${ax})`, `M_tete (${ax})`, `M_tete_${ax}`, dd.moments.M_tete, 'kN.m'),
      donnee(`Moment de pied (${ax})`, `M_pied (${ax})`, `M_pied_${ax}`, dd.moments.M_pied, 'kN.m'),
    );
  } else {
    L.push(
      donnee(`Moment maximal des charges transversales (${ax})`, `M_0 (${ax})`, `M_0_${ax}`, dd.moments.M_0, 'kN.m'),
      texte(`Distribution des moments (${ax})`, DISTRIBUTIONS[dd.moments.distribution]),
    );
  }
  return L;
}

/** Lignes de flexion d'une direction ; les grandeurs infinies (poteau instable) sont omises. */
function lignesFlexion(ax: 'y' | 'z', r: ResultatDirection): LigneCalculXlsx[] {
  const s = `_${ax}`;
  const t = ` (${ax})`;
  const L: LigneCalculXlsx[] = [
    figee(`Longueur efficace${t}`, 'l_0' + t, 'l_0' + s, r.l0, 'mm', '5.8.3.2', 1),
    figee(`Rayon de giration${t}`, 'i' + t, 'i' + s, r.i, 'mm', undefined, 2),
    ligne(`Élancement${t}`, 'λ' + t, 'lambda' + s, `l_0${s}/i${s}`, r.lambda, '-', '5.8.3.2', 2),
    ligne(`Effort normal réduit${t}`, 'n' + t, 'n' + s, 'N_Ed*1000/(A_c*f_cd)', r.n, '-', '5.8.3.1'),
    ligne(`Taux mécanique d’armatures${t}`, 'ω' + t, 'omega' + s, 'A_s*f_yd/(A_c*f_cd)', r.omega, '-', '5.8.3.1'),
    figee(`Coefficient de fluage effectif${t}`, 'φ_ef' + t, 'phi_ef' + s, r.phi_ef, '-', '5.8.4', 3),
    ligne(`Coefficient A${t}`, 'A' + t, 'A_lim' + s, `1/(1+0.2*phi_ef${s})`, r.A, '-', '5.8.3.1'),
    ligne(`Coefficient B${t}`, 'B' + t, 'B_lim' + s, `SQRT(1+2*omega${s})`, r.B, '-', '5.8.3.1'),
    figee(`Coefficient C${t}`, 'C' + t, 'C_lim' + s, r.C, '-', '5.8.3.1'),
    ligne(`Élancement limite${t}`, 'λ_lim' + t, 'lambda_lim' + s, `20*A_lim${s}*B_lim${s}*C_lim${s}/SQRT(n${s})`, r.lambda_lim, '-', '(5.13N)', 2),
    figee(`Excentricité due aux imperfections${t}`, 'e_i' + t, 'e_i' + s, r.e_i, 'mm', '5.2(7)', 2),
    figee(`Excentricité minimale${t}`, 'e_0' + t, 'e_0' + s, r.e_0, 'mm', '6.1(4)', 2),
    figee(`Moment du premier ordre, extrémité 1${t}`, 'M_01' + t, 'M_01' + s, r.M_01, 'kN.m', undefined, 2),
    figee(`Moment du premier ordre, extrémité 2${t}`, 'M_02' + t, 'M_02' + s, r.M_02, 'kN.m', undefined, 2),
    figee(`Moment équivalent du premier ordre${t}`, 'M_0Ed' + t, 'M_0Ed' + s, r.M_0Ed, 'kN.m', '5.8.8.2', 2),
  ];
  if (r.courbure !== null) {
    L.push(
      figee(`Correction K_r${t}`, 'K_r' + t, 'K_r' + s, r.courbure.K_r, '-', '(5.36)'),
      figee(`Correction K_φ${t}`, 'K_φ' + t, 'K_phi' + s, r.courbure.K_phi, '-', '(5.37)'),
      figee(`Courbure 1/r (×10⁻⁶)${t}`, '1/r' + t, 'inv_r' + s, r.courbure.inv_r * 1e6, '10^-6/mm', '5.8.8.3', 4),
      figee(`Flèche du second ordre${t}`, 'e_2' + t, 'e_2' + s, r.courbure.e_2, 'mm', '(5.33)', 2),
      ligne(`Moment du second ordre${t}`, 'M_2' + t, 'M_2' + s, `N_Ed*e_2${s}/1000`, r.courbure.M_2, 'kN.m', '(5.31)', 2),
    );
  }
  if (r.rigidite !== null) {
    L.push(
      figee(`Rigidité nominale${t}`, 'EI' + t, 'EI' + s, r.rigidite.EI, 'kN.m2', '(5.21)', 0),
      ligne(`Charge critique nominale${t}`, 'N_B' + t, 'N_B' + s, `POWER(PI(),2)*EI${s}/POWER(l_0${s}/1000,2)`, r.rigidite.N_B, 'kN', undefined, 1),
      figee(`Coefficient β${t}`, 'β' + t, 'beta' + s, r.rigidite.beta, '-', '5.8.7.3'),
    );
    if (Number.isFinite(r.rigidite.amplification)) {
      L.push(ligne(`Facteur d’amplification${t}`, 'amplification' + t, 'ampl' + s, `1+beta${s}/(N_B${s}/N_Ed-1)`, r.rigidite.amplification, '-', '(5.28)'));
    }
  }
  if (Number.isFinite(r.M_Ed)) L.push(figee(`Moment de calcul${t}`, 'M_Ed' + t, 'M_Ed' + s, r.M_Ed, 'kN.m', '5.8', 2));
  L.push(
    figee(`Moment résistant sous N_Ed${t}`, 'M_Rd' + t, 'M_Rd' + s, r.M_Rd, 'kN.m', '6.1', 2),
    figee(`Position de l’axe neutre${t}`, 'x' + t, 'x' + s, r.x, 'mm', undefined, 1),
  );
  return L;
}

/** Lignes de l'analyse P-delta d'une direction, vides sans analyse ou instable. */
function lignesPDeltaXlsx(ax: 'y' | 'z', r: ResultatDirection): LigneCalculXlsx[] {
  const pd = r.pDelta;
  if (pd === null || !Number.isFinite(pd.M_max) || !Number.isFinite(pd.amplification)) return [];
  const t = ` (${ax})`;
  return [
    figee(`Moment maximal${t}`, 'M_max' + t, `M_max_${ax}`, pd.M_max, 'kN.m', undefined, 2),
    figee(`Facteur d’amplification${t}`, 'amplification' + t, `ampl_pd_${ax}`, pd.amplification, '-'),
  ];
}

/**
 * Le classeur du calcul : donnees, calcul et verifications. Les directions
 * instables n'ont pas de moment de calcul fini, donc pas de verification.
 */
export function classeurColonne(d: DonneesColonne, r: ResultatColonne, p: ProfilEc2, cartouche: CartoucheXlsx): ClasseurCalcul {
  const s = d.section;
  const rect = s.forme === 'rectangulaire';
  const b = beton(d.fck, p);
  const fydV = fyd(d.fyk, p);
  const Ac = aireBeton(s);
  const As = aireAcier(s);

  const geometrie: LigneDonneeXlsx[] = [
    texte('Forme de la section', rect ? 'rectangulaire' : 'circulaire'),
    ...(s.forme === 'rectangulaire'
      ? [
          donnee('Largeur de la section', 'b', 'b', s.b, 'mm'),
          donnee('Hauteur de la section', 'h', 'h', s.h, 'mm'),
          donnee('Distance de l’axe des barres au parement', 'd’', 'd_prime', s.enrobageAxe, 'mm'),
          donnee('Barres sur la face de largeur b', 'n_b', 'n_b', s.nb, '-', undefined, 0),
          donnee('Barres sur la face de hauteur h', 'n_h', 'n_h', s.nh, '-', undefined, 0),
        ]
      : [
          donnee('Diamètre de la section', 'D', 'D', s.D, 'mm'),
          donnee('Distance de l’axe des barres au parement', 'd’', 'd_prime', s.enrobageAxe, 'mm'),
          donnee('Nombre de barres', 'n', 'n_barres', s.n, '-', undefined, 0),
        ]),
    donnee('Diamètre des barres', 'φ', 'phi', s.phi, 'mm'),
    donnee('Longueur libre du poteau', 'l', 'l', d.l, 'mm'),
    ...donneesDirection('y', d.y),
    ...donneesDirection('z', d.z),
  ];

  const donnees: GroupeXlsx<LigneDonneeXlsx>[] = [
    { titre: 'Section et longueurs', lignes: geometrie },
    {
      titre: 'Matériaux',
      lignes: [
        donnee('Résistance caractéristique du béton', 'f_ck', 'f_ck', d.fck, 'MPa'),
        donnee('Limite d’élasticité des armatures', 'f_yk', 'f_yk', d.fyk, 'MPa'),
        coef('Coefficient partiel du béton', 'γ_C', 'gamma_C', p.gamma_C),
        coef('Coefficient partiel de l’acier', 'γ_S', 'gamma_S', p.gamma_S),
        coef('Effets à long terme en compression', 'α_cc', 'alpha_cc', p.alpha_cc),
      ],
    },
    {
      titre: 'Second ordre et fluage',
      lignes: [
        coef('Coefficient partiel du module', 'γ_cE', 'gamma_cE', p.gamma_cE),
        coef('Inclinaison de base des imperfections', 'θ_0', 'theta_0', p.theta_0),
        coef('Rigidité relative minimale d’un encastrement', 'k_min', 'k_min', p.k_min),
        coef('Facteur c de la courbure nominale', 'c', 'v_c', p.c_courbure),
        donnee('Coefficient de fluage final', 'φ(∞,t_0)', 'phi_inf', d.phi_inf, '-'),
        donnee('Rapport du moment quasi permanent au moment de calcul', 'M_0Eqp/M_0Ed', 'rapport_qp', d.rapportQuasiPermanent, '-'),
        donnee('Éléments verticaux contribuant à l’effet total', 'm', 'm_elem', d.m, '-', '5.2(5)', 0),
        texte('Méthode du second ordre', d.methode === 'courbure-nominale' ? 'courbure nominale' : 'rigidité nominale'),
      ],
    },
    { titre: 'Sollicitations de calcul', lignes: [donnee('Effort normal de calcul, compression positive', 'N_Ed', 'N_Ed', d.N_Ed, 'kN')] },
  ];

  const caracteristiques: LigneCalculXlsx[] = [
    ligne('Résistance de calcul du béton', 'f_cd', 'f_cd', 'alpha_cc*f_ck/gamma_C', b.fcd, 'MPa', '3.1.6'),
    ligne('Limite d’élasticité de calcul', 'f_yd', 'f_yd', 'f_yk/gamma_S', fydV, 'MPa', '3.2.7'),
    ligne('Aire de béton', 'A_c', 'A_c', rect ? 'b*h' : 'PI()*POWER(D,2)/4', Ac, 'mm²', undefined, 0),
    ligne('Aire d’armatures', 'A_s', 'A_s', rect ? '(2*n_b+2*n_h-4)*PI()*POWER(phi,2)/4' : 'n_barres*PI()*POWER(phi,2)/4', As, 'mm²', undefined, 0),
  ];

  const calcul: GroupeXlsx<LigneCalculXlsx>[] = [{ titre: 'Caractéristiques de calcul', lignes: caracteristiques }];
  calcul.push({ titre: 'Flexion autour de y', lignes: lignesFlexion('y', r.y) });
  calcul.push({ titre: 'Flexion autour de z', lignes: lignesFlexion('z', r.z) });
  for (const ax of ['y', 'z'] as const) {
    const pd = lignesPDeltaXlsx(ax, r[ax]);
    if (pd.length > 0) calcul.push({ titre: `Analyse P-delta autour de ${ax}`, lignes: pd });
  }
  const dv = r.devie;
  if (dv.a !== null && dv.taux !== null) {
    calcul.push({
      titre: 'Flexion déviée',
      lignes: [figee('Exposant de (5.39)', 'a', 'a_devie', dv.a, '-', '5.8.9', 3), figee('Taux de la flexion déviée', 'taux', 'taux_devie', dv.taux, '-', '(5.39)', 3)],
    });
  }
  calcul.push({ titre: 'Compression centrée', lignes: [figee('Résistance en compression centrée', 'N_Rd,max', 'N_Rd_max', r.N_Rd_max, 'kN', '6.1', 1)] });

  const verifications: VerificationXlsx[] = [];
  for (const ax of ['y', 'z'] as const) {
    const q = r[ax];
    // Poteau instable : pas de moment de calcul fini. Une resistance nulle est admise (taux infini).
    if (!Number.isFinite(q.M_Ed)) continue;
    verifications.push({
      nom: `Flexion autour de ${ax}`,
      sollicitation: `M_Ed_${ax}`,
      resistance: `M_Rd_${ax}`,
      unite: 'kN.m',
      valeurSollicitation: q.M_Ed,
      valeurResistance: q.M_Rd,
      decimales: 2,
      clause: '5.8, 6.1',
    });
  }
  if (dv.a !== null && dv.taux !== null) {
    verifications.push({
      nom: 'Flexion déviée',
      sollicitation: 'taux_devie',
      resistance: '1',
      unite: '-',
      valeurSollicitation: dv.taux,
      valeurResistance: 1,
      clause: '5.8.9, (5.39)',
    });
  }
  return { cartouche, donnees, calcul, verifications };
}
