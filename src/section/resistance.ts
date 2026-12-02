/**
 * Resistance de la section a l'ELU en flexion composee droite, EN 1992-1-1
 * §6.1 : moment resistant M_Rd sous un effort normal N_Ed donne.
 *
 * Unites : N_Ed en kN (compression positive), M_Rd en kN.m, longueurs en mm,
 * contraintes en MPa.
 *
 * Le calcul de section est celui du moteur beton commun (beton-ec2,
 * `verifyUniaxial` et `interactionCurveNM`) : loi parabole-rectangle, acier a
 * palier horizontal sans limite de deformation par defaut, ou, en option, branche inclinee
 * limitee a eps_ud avec pivot A (§3.2.7(2) a), beton-ec2 v0.9.0), beton deplace
 * par les barres deduit, pivot B puis pivot C (figure 6.1). Ce module ne fait
 * que traduire la section du poteau dans son repere (fiche V0, lot N-M). Les
 * valeurs du moteur d'origine sont figees dans tests/reference.
 */

import {
  circularSection,
  interactionCurveNM,
  rectangularSection,
  steelStress,
  verifyUniaxial,
  type ConcreteMaterial,
  type NormProfile,
  type Section as SectionBeton,
  type SteelDuctility,
  type SteelMaterial,
} from 'beton-ec2';
import type { Beton } from '../materiaux/materiaux';
import { contrainteAcier, E_S } from '../materiaux/materiaux';
import { fr } from '../norms/profil';
import type { Axe, Section } from './geometrie';
import { aireAcier, aireBeton, barres, coordonnee, hauteurFlexion } from './geometrie';

const N_PAR_KN = 1000;
/** Bandes d'integration du beton. */
const BANDES = 400;
/**
 * Cotes du polygone qui represente une section circulaire. Son diametre est corrige pour que
 * son aire soit celle du cercle : l'ecart residuel sur M_Rd est alors du second ordre.
 */
const COTES_CERCLE = 64;
const DIAMETRE_EQUIVALENT = Math.sqrt((2 * Math.PI) / (COTES_CERCLE * Math.sin((2 * Math.PI) / COTES_CERCLE)));

export interface EtatSection {
  /** Profondeur de l'axe neutre depuis la fibre la plus comprimee (mm). */
  x: number;
  N: number;
  M: number;
}

/**
 * Section du poteau dans le repere de beton-ec2 pour une flexion autour de `axe` : la fibre
 * comprimee est en haut (z negatif), la coordonnee de flexion u devient z = -u.
 * Les coefficients partiels sont deja dans f_cd et f_yd : le profil transmis vaut 1.
 */
/**
 * Acier pour le moteur : palier horizontal sans ductilite (defaut), ou branche inclinee
 * si `ductilite` est donnee (§3.2.7(2) a)), avec sa limite epsUd.
 */
function acier(f_yd: number, ductilite: SteelDuctility | null | undefined): SteelMaterial {
  const base: SteelMaterial = { fyk: f_yd, gammaS: 1, Es: E_S, fyd: f_yd, epsYd: f_yd / E_S };
  return ductilite ? { ...base, ductility: ductilite } : base;
}

function versBetonEc2(s: Section, b: Beton, f_yd: number, axe: Axe, ductilite?: SteelDuctility | null): { section: SectionBeton; norme: NormProfile } {
  const concrete: ConcreteMaterial = {
    fck: b.fck, gammaC: b.fck / b.fcd, alphaCc: 1, fcd: b.fcd, law: 'parabola-rectangle',
    epsC2: b.epsC2, epsCu2: b.epsCu2, n: b.n,
  };
  const steel = acier(f_yd, ductilite);
  const rebars = barres(s).map((barre) => ({
    y: axe === 'y' ? barre.y : barre.z,
    z: -coordonnee(barre, axe),
    area: barre.A,
    steel,
  }));
  const norme: NormProfile = { name: 'colonne-ec2 (coefficients dans f_cd et f_yd)', gammaC: b.fck / b.fcd, gammaS: 1, alphaCc: 1, nBands: BANDES };
  const section = s.forme === 'circulaire'
    ? circularSection({ diameter: s.D * DIAMETRE_EQUIVALENT, concrete, rebars, segments: COTES_CERCLE })
    : rectangularSection({ width: axe === 'y' ? s.b : s.h, height: hauteurFlexion(s, axe), concrete, rebars });
  return { section, norme };
}

/** Courbe d'interaction N-M (M >= 0), balayage de l'axe neutre jusqu'a la compression centree (kN, kN.m). */
export function courbeNM(
  s: Section,
  b: Beton,
  f_yd: number,
  axe: Axe,
  points = 241,
  ductilite?: SteelDuctility | null,
): Array<{ x: number; N: number; M: number }> {
  const { section, norme } = versBetonEc2(s, b, f_yd, axe, ductilite);
  return interactionCurveNM(section, norme, { steps: points }).map((p) => ({ x: p.neutralAxisDepth, N: p.N, M: Math.abs(p.M) }));
}

/**
 * Effort normal resistant en compression centree N_Rd,max = A_c f_cd + A_s sigma_s(epsilon_c2) (kN).
 * Avec ductilite, sigma_s vient de la loi de l'acier (steelStress) ; sans, palier.
 */
export function compressionMaximale(s: Section, b: Beton, f_yd: number, ductilite?: SteelDuctility | null): number {
  const As = aireAcier(s);
  const sigmaS = ductilite ? steelStress(b.epsC2, acier(f_yd, ductilite)) : contrainteAcier(f_yd, b.epsC2);
  return ((aireBeton(s) - As) * b.fcd + As * sigmaS) / N_PAR_KN;
}

/**
 * Effort normal resistant en traction centree (kN). Palier : -A_s f_yd. Avec ductilite :
 * -A_s sigma_s(epsilon_ud), sigma_s par la loi de l'acier.
 */
export function tractionMaximale(s: Section, f_yd: number, ductilite?: SteelDuctility | null): number {
  if (!ductilite) return (-aireAcier(s) * f_yd) / N_PAR_KN;
  return (aireAcier(s) * steelStress(-ductilite.epsUd, acier(f_yd, ductilite))) / N_PAR_KN;
}

/**
 * N_Rd = A_c f_cd + A_s f_yd, §5.8.9(4) : reference du rapport N_Ed / N_Rd
 * qui fixe l'exposant a de la flexion deviee (kN).
 */
export function NRdDevie(s: Section, b: Beton, f_yd: number): number {
  return (aireBeton(s) * b.fcd + aireAcier(s) * f_yd) / N_PAR_KN;
}

/**
 * Moment resistant sous N_Ed. Leve si N_Ed sort de [traction max ;
 * compression max] : aucun moment n'est alors resistable, et le dire par
 * une erreur vaut mieux qu'un M_Rd nul pris pour un resultat.
 */
export function momentResistant(
  s: Section,
  b: Beton,
  f_yd: number,
  axe: Axe,
  NEd: number,
  ductilite?: SteelDuctility | null,
): EtatSection {
  const nMax = compressionMaximale(s, b, f_yd, ductilite);
  const nMin = tractionMaximale(s, f_yd, ductilite);
  if (NEd > nMax) {
    throw new Error(`N_Ed = ${fr(NEd, 0)} kN dépasse la compression centrée résistante N_Rd,max = ${fr(nMax, 0)} kN.`);
  }
  if (NEd < nMin) {
    throw new Error(`N_Ed = ${fr(NEd, 0)} kN dépasse la traction centrée résistante ${fr(nMin, 0)} kN.`);
  }
  const { section, norme } = versBetonEc2(s, b, f_yd, axe, ductilite);
  const r = verifyUniaxial(section, { N: NEd, M: 0 }, norme);
  if (!r.converged) throw new Error(`N_Ed = ${fr(NEd, 0)} kN : aucun équilibre de la section n'a été trouvé.`);
  return { x: r.neutralAxisDepth, N: r.N_Rd, M: r.M_Rd };
}
