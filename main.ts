// StarShell Harvest — the hand-in program (Node 22, standard library
// only). It copies this repository's game/ and screenshots/ beside it to
// /output and writes /output/dossier.json with the vendored make.fun
// library, the summary the judge reads. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program runs twice in grading and both runs must write the same
// bytes, so it does nothing time- or order-dependent: plain copies, then
// the dossier, then a one-line confirmation on stdout.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, as the kit's gate states them: the dossier text is
// capped at 160 KiB; screenshots at 4 files of 256 KiB; game/ at 993
// files and 48 MiB with paths under 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countTree(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = countTree(path);
      files += sub.files + 1;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const gameTree = countTree(join(out, 'game'));
const shots = existsSync(join(out, 'screenshots'))
  ? readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'))
  : [];
console.log(`game/: ${gameTree.files} files, ${gameTree.bytes} bytes; screenshots/: ${shots.join(', ') || 'none'}`);

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  // The gate refuses a dossier over 1.5 MiB, so report its size here
  // where a local run can see it — the first run wrote 939,742 bytes,
  // comfortably under, but a bigger game would want this warning early.
  const dossierBytes = statSync(join(out, 'dossier.json')).size;
  console.log(`dossier.json written: ${dossierBytes.toLocaleString('en-US')} bytes (gate cap 1,572,864)`);
  if (dossierBytes > 1572864) {
    console.error('main.ts: dossier.json is over the gate cap of 1,572,864 bytes — shrink the game or the screenshots.');
    process.exitCode = 1;
  }
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    console.error('main.ts: game/ and screenshots/ above are what buildDossier refused — fix the files, not the caps.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
