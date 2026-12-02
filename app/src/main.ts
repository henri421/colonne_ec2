/**
 * Cablage de l'interface du poteau. Ce module ne calcule RIEN : il lit les
 * champs, appelle le noyau et confie la mise en forme a `form`, `vue`,
 * `dessins` et `export`, tous purs.
 */

import { avertissementAnnexeLu, brancherFeuilles, lireAnnexe, optionsAnnexe, type BarreFeuilles, type Json } from 'aedificium-ui';
import { blocsEnTexte, definirLangue, langueDuDocument, noteDeCalculHtml, notationTexte, ouvrirOuTelecharger, resultatsEnCsv, svgAutonome, telecharger, telechargerNotePdf } from 'aedificium-ui';
import { beton, fyd, verifierColonne, type ProfilEc2, type ResultatColonne } from '../../src/index';
import { coefsDeLAnnexe, profilDeCalcul } from './annexe';
import { champsDepuisModele, donneesDepuisModele, modeleDepuisChamps, modeleParDefaut, sectionDepuisModele, type ModeleSaisie } from './form';
import { courbeInteraction, dessinInteraction, dessinSection } from './dessins';
import { avertissementsHtml, blocEntrees, blocs, lignesDevie, lignesDirection, lignesPDelta, messageDErreur, tableHtml, verdictHtml } from './vue';
import { STYLES_TRACE } from './export';
import { noteDuCalcul } from './note';
import { classeurDuCalcul, fichierExcel, TYPE_XLSX } from './excel';
import { GROUPE_TETE, nEdDepuisActions, phraseDuLien, sortiesDuPoteau } from './liens';
import './style.css';
import { brancherAides, brancherColonnes, langueCourante } from 'aedificium-ui';
import { aide } from './aides';

definirLangue(langueDuDocument(document));

function exige<T extends Element>(selecteur: string): T {
  const trouve = document.querySelector(selecteur);
  if (trouve === null) throw new Error(`élément absent de la page : ${selecteur}`);
  return trouve as T;
}

const formulaire = exige<HTMLFormElement>('#formulaire');

// Infobulles d'aide des champs (aedificium-ui) : survol du libelle, focus au clavier, toucher.
// Delegation sur la racine : les listes regenerees gardent leur aide.
brancherAides(formulaire, aide);
const role = (nom: string): HTMLElement => exige<HTMLElement>(`[data-role="${nom}"]`);
const champProjet = exige<HTMLInputElement>('[data-role="projet"]');
const champElement = exige<HTMLInputElement>('[data-role="element"]');
const zones = {
  erreurSaisie: role('erreur-saisie'),
  erreur: role('erreur'),
  avertissements: role('avertissements'),
  verdict: role('verdict'),
  section: role('section'),
  interaction: role('interaction'),
  dirY: role('dir-y'),
  dirZ: role('dir-z'),
  pdY: role('pd-y'),
  pdZ: role('pd-z'),
  devie: role('devie'),
};

function champs(): (HTMLInputElement | HTMLSelectElement)[] {
  return Array.from(formulaire.querySelectorAll('[data-champ]'));
}

function valeursDesChamps(): Record<string, string> {
  const v: Record<string, string> = {};
  for (const el of champs()) {
    const nom = el.getAttribute('data-champ');
    if (nom !== null) v[nom] = el.value;
  }
  return v;
}

function ecrireModele(m: ModeleSaisie): void {
  const v = champsDepuisModele(m);
  for (const el of champs()) {
    const nom = el.getAttribute('data-champ');
    if (nom !== null && v[nom] !== undefined) el.value = v[nom];
  }
}

function ajusterLesGroupes(m: ModeleSaisie): void {
  const vis: Record<string, boolean> = {
    rectangulaire: m.forme === 'rectangulaire',
    circulaire: m.forme === 'circulaire',
  };
  for (const p of ['y', 'z'] as const) {
    const s = m[p];
    vis[`${p}-l0-saisie`] = s.l0Mode === 'saisie';
    vis[`${p}-l0-calculee`] = s.l0Mode === 'calculee';
    vis[`${p}-k-tete`] = s.tete === 'souple';
    vis[`${p}-k-pied`] = s.pied === 'souple';
    vis[`${p}-extremites`] = s.origine === 'extremites';
    vis[`${p}-transversales`] = s.origine === 'transversales';
  }
  for (const [g, visible] of Object.entries(vis)) exige<HTMLElement>(`[data-groupe="${g}"]`).hidden = !visible;
}

function montrer(el: HTMLElement, message: string | null): void {
  el.textContent = message === null ? '' : notationTexte(message);
  el.hidden = message === null;
}

const CLE_CARTOUCHE = 'colonne-ec2:cartouche';

/** Cartouche memorise ; un stockage absent ou illisible donne des champs vides. */
function lireCartouche(): { projet: string; element: string } {
  try {
    const lu: unknown = JSON.parse(localStorage.getItem(CLE_CARTOUCHE) ?? '{}');
    if (typeof lu === 'object' && lu !== null) {
      const c = lu as Record<string, unknown>;
      return {
        projet: typeof c['projet'] === 'string' ? c['projet'] : '',
        element: typeof c['element'] === 'string' ? c['element'] : '',
      };
    }
  } catch {
    // Rien de memorise, ou memoire refusee : cartouche vide.
  }
  return { projet: '', element: '' };
}

interface Etat {
  profil: ProfilEc2;
  modele: ModeleSaisie;
  resultat: ResultatColonne;
  dessins: string[];
}

let etat: Etat | null = null;

/**
 * Recalcule et repeint. En cas d'echec, l'erreur s'affiche et le dernier
 * resultat valide reste en place, sous elle.
 */
/** Feuilles de calcul d'un projet de la suite : la feuille est le releve des champs. */
let barre: BarreFeuilles | null = null;

/** N_Ed recu d'une autre feuille : champ en lecture seule et phrase de provenance, tant que le lien existe. */
function majLienNEd(): void {
  const champ = exige<HTMLInputElement>('[data-champ="ned"]');
  const note = role('lien-ned');
  const lien = barre?.lien(GROUPE_TETE) ?? null;
  champ.readOnly = lien !== null;
  note.hidden = lien === null;
  if (lien !== null) {
    try {
      const { NEd, formule } = nEdDepuisActions(lien.valeur);
      note.textContent = phraseDuLien(NEd, formule, lien.provenance);
    } catch (e) {
      note.textContent = String((e as Error).message);
    }
  }
}

function rafraichir(): void {
  barre?.signaler();
  majLienNEd();
  const lecture = modeleDepuisChamps(valeursDesChamps());
  if (!lecture.ok) {
    montrer(zones.erreurSaisie, lecture.message);
    return;
  }
  montrer(zones.erreurSaisie, null);
  const m = lecture.modele;
  ajusterLesGroupes(m);
  try {
    const PROFIL = profilDeCalcul(m.annexe, m.coefs);
    const r = verifierColonne(donneesDepuisModele(m), PROFIL);
    const s = sectionDepuisModele(m);
    const b = beton(m.fck, PROFIL);
    const f = fyd(m.fyk, PROFIL);
    const svgSection = dessinSection(s);
    const svgInter = dessinInteraction({ y: courbeInteraction(s, b, f, 'y', r.ductilite), z: courbeInteraction(s, b, f, 'z', r.ductilite) }, r);
    zones.verdict.innerHTML = verdictHtml(r);
    const annexe = m.annexe === 'lu' ? [avertissementAnnexeLu()].filter((a) => a !== '') : [];
    zones.avertissements.innerHTML = avertissementsHtml([...annexe, ...r.avertissements, ...r.dispositions.avertissements]);
    zones.section.innerHTML = svgSection;
    zones.interaction.innerHTML = svgInter;
    zones.dirY.innerHTML = tableHtml(lignesDirection(r.y));
    zones.dirZ.innerHTML = tableHtml(lignesDirection(r.z));
    zones.pdY.innerHTML = tableHtml(lignesPDelta(r.y));
    zones.pdZ.innerHTML = tableHtml(lignesPDelta(r.z));
    zones.devie.innerHTML = tableHtml(lignesDevie(r));
    etat = { profil: PROFIL, modele: m, resultat: r, dessins: [svgSection, svgInter] };
    montrer(zones.erreur, null);
  } catch (e) {
    montrer(zones.erreur, messageDErreur(e));
  }
}

document.addEventListener('click', (ev) => {
  const cible = ev.target;
  if (!(cible instanceof HTMLElement)) return;
  const action = cible.dataset.action;
  if (action === undefined || !action.startsWith('exporter-') || etat === null) return;
  const e = etat;
  // Un bouton par dessin : deux telechargements lances d'un meme clic, les
  // navigateurs bloquent le second, et le diagramme N-M ne sortait pas.
  if (action === 'exporter-section' || action === 'exporter-interaction') {
    const i = action === 'exporter-section' ? 0 : 1;
    const svg = e.dessins[i];
    if (svg !== undefined) telecharger(`colonne-${i === 0 ? 'section' : 'interaction'}.svg`, svgAutonome(svg, STYLES_TRACE), 'image/svg+xml;charset=utf-8');
  } else if (action === 'exporter-excel') {
    const classeur = classeurDuCalcul(e.profil, e.modele, e.resultat, {
      titre: exige<HTMLElement>('header h1').textContent ?? 'colonne-ec2',
      projet: champProjet.value,
      element: champElement.value,
      date: new Date().toISOString().slice(0, 10),
    });
    const f = fichierExcel(classeur);
    telecharger(f.nom, f.octets, TYPE_XLSX);
  } else if (action === 'exporter-resultats') {
    telecharger('colonne-resultats.csv', resultatsEnCsv(blocsEnTexte([blocEntrees(e.modele), ...blocs(e.resultat)])), 'text/csv;charset=utf-8');
  } else if (action === 'exporter-note' || action === 'exporter-note-pdf') {
    const note = noteDuCalcul(
      e.profil,
      e.modele,
      e.resultat,
      { section: e.dessins[0] ?? '', interaction: e.dessins[1] ?? '' },
      { projet: champProjet.value, element: champElement.value, date: new Date().toISOString().slice(0, 10) }
    );
    if (action === 'exporter-note') ouvrirOuTelecharger('colonne-note.html', noteDeCalculHtml(note, STYLES_TRACE));
    else {
      cible.setAttribute('aria-busy', 'true');
      void telechargerNotePdf('colonne-note.pdf', note, STYLES_TRACE).finally(() => cible.removeAttribute('aria-busy'));
    }
  }
});

const memorise = lireCartouche();
champProjet.value = memorise.projet;
champElement.value = memorise.element;

// Le cartouche vit hors du formulaire : le saisir ne relance pas le calcul.
exige<HTMLElement>('#sorties').addEventListener('input', () => {
  try {
    localStorage.setItem(CLE_CARTOUCHE, JSON.stringify({ projet: champProjet.value, element: champElement.value }));
  } catch {
    // Memoire refusee : le cartouche reste valable pour la session.
  }
});

exige<HTMLSelectElement>('[data-champ="annexe"]').innerHTML = optionsAnnexe('recommande');
ecrireModele(modeleParDefaut());
// Changer d'annexe repremplit ses coefficients ; chacun reste modifiable ensuite.
formulaire.addEventListener('change', (ev) => {
  const cible = ev.target;
  if (!(cible instanceof HTMLSelectElement) || cible.dataset.champ !== 'annexe') return;
  const coefs = coefsDeLAnnexe(lireAnnexe(cible.value));
  for (const [k, x] of Object.entries(coefs)) {
    const champ = formulaire.querySelector<HTMLInputElement>(`[data-champ="coef_${k}"]`);
    if (champ !== null) champ.value = champsDepuisModele({ ...modeleParDefaut(), coefs })[`coef_${k}`] ?? String(x);
  }
});
formulaire.addEventListener('input', rafraichir);
formulaire.addEventListener('change', rafraichir);
barre = brancherFeuilles({
  app: 'colonne_ec2',
  nomApp: exige<HTMLElement>('header h1').textContent ?? 'colonne_ec2',
  conteneur: exige<HTMLElement>('[data-role="feuilles"]'),
  lire: () => valeursDesChamps() as Json,
  charger: (d) => {
    ecrireModele(modeleParDefaut());
    if (d !== null) {
      const v = d as Record<string, string>;
      for (const el of champs()) {
        const valeur = v[el.getAttribute('data-champ') ?? ''];
        if (valeur === undefined) continue;
        if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = valeur === 'oui';
        else el.value = valeur;
      }
    }
    rafraichir();
  },
  // Charges recues des poutres du projet, par action (fiche V0, T8).
  groupes: [{ cle: GROUPE_TETE, libelle: document.documentElement.lang === 'en' ? 'Loads at the top' : 'Charges en tête', unite: 'kN' }],
  appliquerLien: (_cle, valeur) => {
    const champ = exige<HTMLInputElement>('[data-champ="ned"]');
    champ.value = String(Math.round(nEdDepuisActions(valeur).NEd * 1000) / 1000);
    rafraichir();
  },
  sorties: () => sortiesDuPoteau(barre?.lien(GROUPE_TETE)?.valeur ?? null),
});

rafraichir();

/**
 * Colonnes redimensionnables (aedificium-ui) : la saisie et les resultats se partagent la largeur au
 * gre de l'utilisateur, largeurs gardees dans ce navigateur, double-clic pour revenir
 * aux largeurs par defaut. Seulement au-dessus de 60rem ; en dessous, la feuille de
 * style empile les colonnes et rien n'est applique.
 */
const grille = document.querySelector('main');
if (grille instanceof HTMLElement) {
  brancherColonnes(grille, {
    cle: 'colonne-ec2',
    minimums: [320, 400],
    actifSi: '(min-width: 60.01rem)',
    libelle:
      langueCourante() === 'en'
        ? 'Drag to resize the columns; double-click: default widths'
        : 'Tirer pour redimensionner les colonnes ; double-clic : largeurs par défaut',
  });
}

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  void import('./pwa').then((m) => m.enregistrerServiceWorker());
}
