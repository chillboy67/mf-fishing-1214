// Lanternwater hand-in program.
//
// Copies the playable game (game/) and its screenshots (screenshots/) from
// this repository into the output directory, then writes dossier.json with
// the kit's buildDossier so the judge sees exactly the files shipped here.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1_000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(
  `Lanternwater hand-in complete: game/ + screenshots/ copied, ` +
    `dossier.json is ${dossier.length} bytes, output at ${outputDir}`,
);
