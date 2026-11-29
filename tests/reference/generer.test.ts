// Ecrit reference.json avec le moteur courant. Lance seulement avec GENERER_REFERENCE=1.
import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { casPoteaux, casSection } from './cas';

it.runIf(process.env.GENERER_REFERENCE === '1')('ecrit reference.json', () => {
  const sortie = { genere: 'moteur N-M d origine de colonne-ec2 (avant beton-ec2)', section: casSection(), poteaux: casPoteaux() };
  writeFileSync(fileURLToPath(new URL('./reference.json', import.meta.url)), JSON.stringify(sortie, null, 1) + '\n');
});
