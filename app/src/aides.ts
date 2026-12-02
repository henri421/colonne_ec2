/**
 * Textes des infobulles d'aide des champs (aedificium-ui, `brancherAides`). PUR.
 *
 * Cle : le `data-champ` (ou `data-role`) d'un champ de la page. Texte [francais, anglais],
 * lu au rendu dans la langue courante. Une clause n'est citee que si elle est sure.
 */

import { langueCourante } from 'aedificium-ui';

const AIDES: Record<string, [string, string]> = {
  // --- Section ---
  forme: ['Forme de la section : rectangulaire (b × h) ou circulaire (diamètre D).', 'Cross-section shape: rectangular (b × h) or circular (diameter D).'],
  b: ['Dimension de la section selon y, en mm. Elle intervient dans la flexion autour de z.', 'Section dimension along y, in mm. It governs bending about z.'],
  h: ['Dimension de la section selon z, en mm. Elle intervient dans la flexion autour de y.', 'Section dimension along z, in mm. It governs bending about y.'],
  nb: ['Nombre de barres sur chaque face parallèle à b, coins compris. Avec nb = nh = 3, le poteau compte 8 barres.', 'Number of bars on each face parallel to b, corners included. With nb = nh = 3, the column has 8 bars.'],
  nh: ['Nombre de barres sur chaque face parallèle à h, coins compris.', 'Number of bars on each face parallel to h, corners included.'],
  D: ['Diamètre de la section circulaire, en mm.', 'Diameter of the circular section, in mm.'],
  n: ['Nombre de barres réparties sur le cercle.', 'Number of bars spaced around the circle.'],
  phi: ['Diamètre des barres longitudinales, en mm, par exemple 12, 16, 20 ou 25.', 'Diameter of the longitudinal bars, in mm, for example 12, 16, 20 or 25.'],
  enrobage: ['Distance du parement à l’axe des barres, en mm : enrobage, plus le cadre, plus la demi-barre.', 'Distance from the face to the bar axis, in mm: cover, plus the stirrup, plus half a bar.'],
  phi_cadre: ['Diamètre des cadres, en mm. Renseigner ce champ et l’espacement ensemble, ou laisser les deux vides.', 'Stirrup diameter, in mm. Fill this field and the spacing together, or leave both empty.'],
  s_cadre: ['Espacement des cadres, en mm, noté s<sub>cl,t</sub>. Il est comparé au maximum de la norme (§9.5.3(3)).', 'Stirrup spacing, in mm, noted s<sub>cl,t</sub>. It is compared with the code maximum (§9.5.3(3)).'],
  // --- Materiaux et effort ---
  fck: ['Résistance caractéristique du béton sur cylindre, en MPa. Le béton C30/37 correspond à 30 MPa.', 'Characteristic cylinder strength of the concrete, in MPa. Concrete C30/37 corresponds to 30 MPa.'],
  fyk: ['Limite d’élasticité caractéristique de l’acier, en MPa. 500 pour les aciers courants.', 'Characteristic yield strength of the steel, in MPa. 500 for common reinforcing steel.'],
  branche_acier: ['Loi de l’acier à l’ELU : palier horizontal, ou branche inclinée (§3.2.7(2)). Le palier est le réglage par défaut.', 'Steel law at ULS: horizontal plateau, or inclined branch (§3.2.7(2)). The plateau is the default.'],
  k_acier: ['Rapport f<sub>t</sub> / f<sub>y</sub> de la branche inclinée, sans unité. Valeurs usuelles : 1,05 à 1,08 selon la classe de ductilité.', 'Ratio f<sub>t</sub> / f<sub>y</sub> of the inclined branch, unitless. Common values: 1.05 to 1.08, depending on the ductility class.'],
  eps_uk: ['Allongement sous charge maximale de l’acier, en ‰. Valeurs usuelles : 25 à 50 ‰ selon la classe de ductilité.', 'Strain at maximum load of the steel, in ‰. Common values: 25 to 50 ‰, depending on the ductility class.'],
  l: ['Longueur libre du poteau, en m, entre ses appuis (planchers ou fondations). La longueur efficace l<sub>0</sub> en dérive.', 'Clear length of the column, in m, between its supports (floors or foundation). The effective length l<sub>0</sub> derives from it.'],
  ned: ['Effort normal de calcul en compression, en kN.', 'Design axial force in compression, in kN.'],
  m: ['Nombre d’éléments verticaux contribuant à l’imperfection géométrique (§5.2(5)). 1 pour un poteau isolé.', 'Number of vertical members contributing to the geometric imperfection (§5.2(5)). 1 for a single column.'],
  // --- Annexe nationale et coefficients ---
  annexe: ['Annexe nationale : fixe les coefficients proposés ci-dessous. Chacun reste modifiable.', 'National annex: sets the coefficients proposed below. Each one can be changed.'],
  coef_gamma_C: ['Coefficient partiel du béton. 1,5 en valeur recommandée (tableau 2.1N).', 'Partial factor for concrete. 1.5 in the recommended values (table 2.1N).'],
  coef_gamma_S: ['Coefficient partiel de l’acier. 1,15 en valeur recommandée (tableau 2.1N).', 'Partial factor for steel. 1.15 in the recommended values (table 2.1N).'],
  coef_alpha_cc: ['Coefficient d’effet à long terme sur la résistance du béton en compression (§3.1.6(1)P). 1 en valeur recommandée.', 'Long-term effect factor on the compressive strength of concrete (§3.1.6(1)P). 1 in the recommended values.'],
  coef_gamma_cE: ['Coefficient partiel du module du béton pour les effets du second ordre (§5.8.6(3)). 1,2 en valeur recommandée.', 'Partial factor for the concrete modulus in second-order effects (§5.8.6(3)). 1.2 in the recommended values.'],
  coef_theta_0: ['Inclinaison de base de l’imperfection géométrique (§5.2(5)). 1/200 en valeur recommandée.', 'Basic inclination of the geometric imperfection (§5.2(5)). 1/200 in the recommended values.'],
  coef_k_min: ['Valeur minimale de k pour un encastrement, qui borne la longueur efficace (§5.8.3.2(3)). 0,1 en valeur recommandée.', 'Minimum value of k for a fixed end, which bounds the effective length (§5.8.3.2(3)). 0.1 in the recommended values.'],
  coef_c_courbure: ['Coefficient c de la courbure nominale (§5.8.8.2(4)). 10 en valeur recommandée.', 'Coefficient c of the nominal curvature (§5.8.8.2(4)). 10 in the recommended values.'],
  coef_phi_min_long: ['Diamètre minimal des barres longitudinales, en mm (§9.5.2(1)). 8 mm en valeur recommandée.', 'Minimum diameter of the longitudinal bars, in mm (§9.5.2(1)). 8 mm in the recommended values.'],
  coef_k_As_N: ['Facteur k de l’aire minimale d’armatures : A<sub>s,min</sub> = k × N<sub>Ed</sub> / f<sub>yd</sub> (§9.5.2(2)). 0,1 en valeur recommandée.', 'Factor k for the minimum reinforcement area: A<sub>s,min</sub> = k × N<sub>Ed</sub> / f<sub>yd</sub> (§9.5.2(2)). 0.1 in the recommended values.'],
  coef_rho_min: ['Taux minimal d’armatures longitudinales, rapporté à la section de béton (§9.5.2(2)). 0,002, soit 0,2 %, en valeur recommandée.', 'Minimum longitudinal reinforcement ratio, relative to the concrete section (§9.5.2(2)). 0.002, that is 0.2 %, in the recommended values.'],
  coef_rho_max: ['Taux maximal d’armatures longitudinales (§9.5.2(3)). 0,04, soit 4 %, en valeur recommandée.', 'Maximum longitudinal reinforcement ratio (§9.5.2(3)). 0.04, that is 4 %, in the recommended values.'],
  coef_rho_max_recouvrement: ['Taux maximal d’armatures longitudinales dans une zone de recouvrement (§9.5.2(3)). 0,08, soit 8 %, en valeur recommandée.', 'Maximum longitudinal reinforcement ratio in a lap splice zone (§9.5.2(3)). 0.08, that is 8 %, in the recommended values.'],
  coef_k_sclt: ['Multiple du diamètre des barres longitudinales qui borne l’espacement des cadres (§9.5.3(3)). 20 en valeur recommandée.', 'Multiple of the longitudinal bar diameter that bounds the stirrup spacing (§9.5.3(3)). 20 in the recommended values.'],
  coef_s_clt_abs: ['Espacement absolu maximal des cadres, en mm (§9.5.3(3)). 400 mm en valeur recommandée.', 'Absolute maximum stirrup spacing, in mm (§9.5.3(3)). 400 mm in the recommended values.'],
  coef_r_eps_ud: ['Rapport r = ε<sub>ud</sub> / ε<sub>uk</sub> de la branche inclinée (§3.2.7(2) note 1). 0,9 en valeur recommandée.', 'Ratio r = ε<sub>ud</sub> / ε<sub>uk</sub> of the inclined branch (§3.2.7(2) note 1). 0.9 in the recommended values.'],
  // --- Fluage et methode ---
  phi_inf: ['Coefficient de fluage final du béton. De l’ordre de 2 à 3 pour un béton courant, selon l’âge au chargement et l’humidité. Valeur par défaut : 2,5.', 'Final creep coefficient of the concrete. Of the order of 2 to 3 for ordinary concrete, depending on the age at loading and the humidity. Default: 2.5.'],
  rapport: ['Rapport du moment quasi permanent sur le moment de calcul à l’ELU, pour le fluage. Valeur par défaut : 0,6.', 'Ratio of the quasi-permanent moment to the ULS design moment, used for creep. Default: 0.6.'],
  methode: ['Deux méthodes simplifiées de l’Eurocode 2 : courbure nominale (§5.8.8) ou rigidité nominale (§5.8.7).', 'Two simplified Eurocode 2 methods: nominal curvature (§5.8.8) or nominal stiffness (§5.8.7).'],
  // --- Flexion autour de y (dimension h) ---
  y_l0_mode: ['Calculée : l<sub>0</sub> est déduit des liaisons en tête et en pied (§5.8.3.2). Saisie : vous donnez l<sub>0</sub> directement.', 'Calculated: l<sub>0</sub> comes from the end restraints (§5.8.3.2). Entered: you give l<sub>0</sub> directly.'],
  y_contreventement: ['Contreventé : les déplacements latéraux sont empêchés. Non contreventé : le poteau peut se déplacer, et la longueur efficace augmente.', 'Braced: sideways movement is prevented. Unbraced: the column can sway, and the effective length increases.'],
  y_l0: ['Longueur efficace de flambement, en m, si elle est saisie directement.', 'Effective buckling length, in m, when it is entered directly.'],
  y_tete: ['Liaison en tête : articulée, encastrée (k = 0,1) ou souple avec un k saisi ci-dessous.', 'Top restraint: pinned, fixed (k = 0.1) or flexible with a k value entered below.'],
  y_k_tete: ['Souplesse relative de la liaison en tête. Plus k est grand, plus la liaison est souple ; 0,1 correspond à un encastrement.', 'Relative flexibility of the top restraint. The larger k, the more flexible the restraint; 0.1 means fixed.'],
  y_pied: ['Liaison en pied : articulée, encastrée (k = 0,1) ou souple avec un k saisi ci-dessous.', 'Foot restraint: pinned, fixed (k = 0.1) or flexible with a k value entered below.'],
  y_k_pied: ['Souplesse relative de la liaison en pied. Plus k est grand, plus la liaison est souple ; 0,1 correspond à un encastrement.', 'Relative flexibility of the foot restraint. The larger k, the more flexible the restraint; 0.1 means fixed.'],
  y_origine: ['Moments d’extrémité : moments connus en tête et en pied. Charges transversales : un moment maximal M<sub>0</sub> et sa forme.', 'End moments: known moments at the top and the foot. Transverse loads: a maximum moment M<sub>0</sub> and its shape.'],
  y_m_tete: ['Moment du premier ordre en tête, en kN.m. Signe opposé à celui du pied = double courbure.', 'First-order moment at the top, in kN.m. Sign opposite to the foot moment = double curvature.'],
  y_m_pied: ['Moment du premier ordre en pied, en kN.m. Même signe que le moment en tête = simple courbure ; signe opposé = double courbure.', 'First-order moment at the foot, in kN.m. Same sign as the top moment = single curvature; opposite sign = double curvature.'],
  y_m0: ['Moment maximal du premier ordre dû aux charges transversales, en kN.m.', 'Maximum first-order moment due to transverse loads, in kN.m.'],
  y_distribution: ['Forme du moment entre les extrémités. Elle fixe le coefficient c<sub>0</sub> : 9,6 parabolique, 12 triangulaire, 8 constant.', 'Shape of the moment between the ends. It sets the coefficient c<sub>0</sub>: 9.6 parabolic, 12 triangular, 8 constant.'],
  // --- Flexion autour de z (dimension b) ---
  z_l0_mode: ['Calculée : l<sub>0</sub> est déduit des liaisons en tête et en pied (§5.8.3.2). Saisie : vous donnez l<sub>0</sub> directement.', 'Calculated: l<sub>0</sub> comes from the end restraints (§5.8.3.2). Entered: you give l<sub>0</sub> directly.'],
  z_contreventement: ['Contreventé : les déplacements latéraux sont empêchés. Non contreventé : le poteau peut se déplacer, et la longueur efficace augmente.', 'Braced: sideways movement is prevented. Unbraced: the column can sway, and the effective length increases.'],
  z_l0: ['Longueur efficace de flambement, en m, si elle est saisie directement.', 'Effective buckling length, in m, when it is entered directly.'],
  z_tete: ['Liaison en tête : articulée, encastrée (k = 0,1) ou souple avec un k saisi ci-dessous.', 'Top restraint: pinned, fixed (k = 0.1) or flexible with a k value entered below.'],
  z_k_tete: ['Souplesse relative de la liaison en tête. Plus k est grand, plus la liaison est souple ; 0,1 correspond à un encastrement.', 'Relative flexibility of the top restraint. The larger k, the more flexible the restraint; 0.1 means fixed.'],
  z_pied: ['Liaison en pied : articulée, encastrée (k = 0,1) ou souple avec un k saisi ci-dessous.', 'Foot restraint: pinned, fixed (k = 0.1) or flexible with a k value entered below.'],
  z_k_pied: ['Souplesse relative de la liaison en pied. Plus k est grand, plus la liaison est souple ; 0,1 correspond à un encastrement.', 'Relative flexibility of the foot restraint. The larger k, the more flexible the restraint; 0.1 means fixed.'],
  z_origine: ['Moments d’extrémité : moments connus en tête et en pied. Charges transversales : un moment maximal M<sub>0</sub> et sa forme.', 'End moments: known moments at the top and the foot. Transverse loads: a maximum moment M<sub>0</sub> and its shape.'],
  z_m_tete: ['Moment du premier ordre en tête, en kN.m. Signe opposé à celui du pied = double courbure.', 'First-order moment at the top, in kN.m. Sign opposite to the foot moment = double curvature.'],
  z_m_pied: ['Moment du premier ordre en pied, en kN.m. Même signe que le moment en tête = simple courbure ; signe opposé = double courbure.', 'First-order moment at the foot, in kN.m. Same sign as the top moment = single curvature; opposite sign = double curvature.'],
  z_m0: ['Moment maximal du premier ordre dû aux charges transversales, en kN.m.', 'Maximum first-order moment due to transverse loads, in kN.m.'],
  z_distribution: ['Forme du moment entre les extrémités. Elle fixe le coefficient c<sub>0</sub> : 9,6 parabolique, 12 triangulaire, 8 constant.', 'Shape of the moment between the ends. It sets the coefficient c<sub>0</sub>: 9.6 parabolic, 12 triangular, 8 constant.'],
};

/** Texte de l'aide d'une cle, dans la langue courante ; `undefined` si la cle n'a pas d'aide. */
export function aide(cle: string): string | undefined {
  const a = AIDES[cle];
  return a ? a[langueCourante() === 'en' ? 1 : 0] : undefined;
}

/** Toutes les cles qui ont une aide. */
export const CLES_AIDE: readonly string[] = Object.keys(AIDES);
