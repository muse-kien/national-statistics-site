// VietStat entrypoint — the program that hands this entry in.
//
// What lives beside this file is the whole entry: app/ holds "VietStat —
// Vietnam in Numbers", a static national statistics site (plain HTML, CSS
// and ES modules, no build step and nothing fetched from the network), and
// screenshots/ holds the pictures of it that go on the cover sheet.
//
// Running this file does the hand-in: it mirrors app/ and screenshots/ into
// the output directory and writes dossier.json there with the vendored
// make.fun library in vendor/makefun-frontend.ts. That library file is the
// kit's own and stays exactly as delivered, because the scorer rebuilds the
// dossier with its own copy and expects the two to match byte for byte.
//
// In the grader the output directory is /output; anywhere else the
// MAKEFUN_OUTPUT_DIR environment variable names it instead:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// For a local look at the site itself, `node serve.ts` serves app/ on
// http://localhost:8080.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// A few facts about the entry, printed at the end of the run so the log of a
// hand-in says what was handed in.
const ENTRY = {
  title: 'VietStat — Vietnam in Numbers',
  subject: 'National statistics of Vietnam: people, economy, regions and trends',
  sections: ['Overview', 'Population', 'Economy', 'Regions', 'Trends', 'Compare', 'Sources'],
};

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy one folder of the entry into the output directory, when it exists.
function mirrorIntoOutput(folder: string): boolean {
  const from = join(repoRoot, folder);
  if (!existsSync(from)) return false;
  cpSync(from, join(outputDir, folder), { recursive: true });
  return true;
}

mkdirSync(outputDir, { recursive: true });
const copiedApp = mirrorIntoOutput('app');
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
const copiedShots = mirrorIntoOutput('screenshots');

// The caps handed to buildDossier are the scorer's own (reference/gate.json):
// the text cap shapes the dossier's bytes, and the rest restate the limits an
// entry is refused for crossing — over 4 screenshots or one past 256 KiB,
// over 993 files and directories in app/, or over 16 MiB of app files.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(
  `${ENTRY.title}: handed in ${ENTRY.sections.length} sections (${ENTRY.sections.join(', ')}); ` +
    `app ${copiedApp ? 'copied' : 'MISSING'}, screenshots ${copiedShots ? 'copied' : 'none'}, ` +
    `dossier.json ${dossier.length} bytes -> ${outputDir}`,
);
