# Validation : poteau B1 comparé à SCIA Engineer

Note de calcul SCIA Engineer d'un poteau rectangulaire, selon l'EN 1992-1-1 avec l'annexe luxembourgeoise.
Les valeurs de SCIA sont relevées dans sa note. Le cas est figé par
`tests/validation-scia-poteau-b1.test.ts`. État au 01/12/2026.

## Données

- Section : 300 mm (y) × 400 mm (z).
- Armatures : 4 HA16 à 51 mm des bords (c_nom = 35 mm, étriers HA8). Béton C30/37, acier B500B.
- Poteau : l = 3,6 m, l₀ = 7,21 m dans les deux sens, non contreventé.
- Effort ELU : N_Ed = 29,3 kN (1,35 G + 1,5 Q), sans moment.
- Annexe luxembourgeoise : α_cc = 0,85, f_cd = 17 MPa, f_yd = 434,8 MPa.

Lois de matériaux :
- SCIA : béton bilinéaire (ε_c3 = 1,75 ‰) et acier à branche inclinée (k = 1,08, ε_ud = 45 ‰,
  σ = 466 MPa à ε_ud).
- Outil : béton parabole-rectangle et acier à palier horizontal.

## Résultats

| Grandeur | SCIA | Outil | Écart |
|---|---|---|---|
| N_Rd, compression centrée | 2 390 kN | 2 348 kN | −1,8 % |
| N_Rd, traction pure | 375 kN | 350 kN | −6,7 % |
| M_Rd,y sous N = −29,3 kN | ≈ 65 kN·m (diagramme) | 62,7 kN·m | ≈ −4 % |
| M_Rd,z sous N = −29,3 kN | ≈ 46 kN·m (diagramme) | 45,5 kN·m | ≈ −1 % |
| M_Rd,y maximal | ≈ 150 kN·m vers N ≈ −850 kN | 149,1 kN·m à N = −885 kN | < 1 % |
| M_Rd,z maximal | ≈ 107 kN·m vers N ≈ −750 kN | 106,6 kN·m à N = −834 kN | < 1 % |
| Élancements λ_y ; λ_z | — | 62,4 ; 83,3 (second ordre négligeable) | — |
| M_Ed | 0 | 0,59 kN·m (e₀ = 20 mm) | — |
| A_s,min (9.12N) | 240 mm² | non vérifié par l'outil | — |

## Explication des écarts

1. **Compression centrée.** Les 2 390 kN de SCIA valent exactement 17 × 120 000 + 804 × 434,8 : la
   section brute sans déduction des barres, et l'acier à f_yd.
   - L'outil limite la déformation à ε_c2 = 2 ‰ (6.1(5)) et déduit les barres : 17 × 119 196 + 804 × 400 =
     2 348 kN.
   - Avec la loi bilinéaire de SCIA, la même règle donnerait ε_c3 = 1,75 ‰, soit 350 MPa dans l'acier et
     2 308 kN. Les 2 390 kN de SCIA sont donc du côté non sûr.
2. **Traction pure.** La branche inclinée de l'acier (3.2.7(2) a)) donne 466 MPa contre 434,8 MPa au palier.
   Les deux lois sont permises par la norme.
   Depuis le 02/12/2026, l'outil propose la branche inclinée en option (k = 1,08, ε_uk = 50 ‰, r = 0,9) :
   il trouve alors 374,7 kN, comme SCIA (`tests/acier-incline.test.ts`).
3. **Flexion.** Les écarts restent dans la précision de lecture des diagrammes de SCIA. La branche inclinée
   ajoute un peu de résistance quand l'acier tendu s'allonge beaucoup.
4. **Excentricité minimale.** SCIA ne compte ni e₀ ni les imperfections quand N_Ed < 0,1 f_cd A_c. Cette
   règle est propre au logiciel. L'outil applique e₀ = max(h/30 ; 20 mm) à tout élément comprimé
   (6.1(4)). L'effet est négligeable ici.

Ce poteau est peu chargé (N_Ed / N_Rd = 0,012). Il ne met à l'épreuve ni le second ordre ni le calcul de
l'armature requise. Un cas chargé reste à comparer.
