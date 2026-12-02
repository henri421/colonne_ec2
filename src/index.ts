/**
 * colonne-ec2 — noyau de calcul.
 *
 * Poteaux en beton arme : resistance de section, flambement et effets du
 * second ordre (EN 1992-1-1 §5.8), analyse P-delta, flexion deviee.
 */

export * from './domaines/resultat';
export type { ResultatPoteau95, ConstatPoteau95 } from 'beton-ec2';
export { ec2Recommande, verifierProfil, type ProfilEc2, type ValeurSourcee } from './norms/profil';
export { beton, contrainteBeton, contrainteAcier, ductiliteDe, fyd, E_S, type Beton } from './materiaux/materiaux';
export type { SteelDuctility } from 'beton-ec2';
export {
  barres,
  aireBeton,
  aireAcier,
  inertieBeton,
  inertieAcier,
  rayonDeGiration,
  hauteurFlexion,
  hauteurUtileCourbure,
  type Axe,
  type Barre,
  type Section,
} from './section/geometrie';
export { momentResistant, courbeNM, compressionMaximale, tractionMaximale, NRdDevie, type EtatSection } from './section/resistance';
export { longueurEfficace, elancementLimite, momentsOrdonnes } from './second-ordre/longueur-et-elancement';
export { imperfection, excentriciteMinimale, fluageEffectif, MM_PAR_M } from './second-ordre/imperfections-et-fluage';
export { courbureNominale, rigiditeNominale, coefficientC0, facteurCourbure, C_COURBURE_MOMENT_CONSTANT, pDelta, type FormeMoment } from './second-ordre/methodes';
export { verifierColonne, exposantDevie } from './second-ordre/verifier-colonne';
export { classeurColonne } from './formules';
