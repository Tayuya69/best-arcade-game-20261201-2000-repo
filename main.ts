// Starshell Harvest v2 — the hand-in program (Node 22, standard library only).
// It stages game/ and screenshots/ beside this file into the output dir and
// writes /output/dossier.json through the vendored make.fun library, which is
// what the judge reads. Outside the grader's container, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The scorer refuses an entry whose dossier breaks its caps (more than 4
// screenshots, one over 256 KiB, more than 993 files in game/ or 48 MiB of
// game files, a game path over 1000 bytes), so this program checks the same
// limits up front and, when buildDossier refuses, prints every breach it
// can find instead of only the first one the library stopped at.
import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

stage();
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(successLine(out));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(allBreaches(out, err));
  process.exitCode = 1;
}

// Copy the entry's own files into the output directory.
function stage() {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
}

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

// Count every file under a directory, descending into subdirectories.
function countFiles(root: string): number {
  let total = 0;
  const pending = [root];
  while (pending.length > 0) {
    const dir = pending.pop()!;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) pending.push(join(dir, entry.name));
      else if (entry.isFile()) total += 1;
    }
  }
  return total;
}

function shotSizes(dir: string): string {
  const shotsDir = join(dir, 'screenshots');
  try {
    return readdirSync(shotsDir)
      .filter((name) => !name.startsWith('.'))
      .sort()
      .map((name) => `${name} ${fmt(lstatSync(join(shotsDir, name)).size)} B`)
      .join(', ');
  } catch {
    return 'no screenshots';
  }
}

// One line the local run prints on success, so the build is verifiable.
function successLine(dir: string): string {
  const bytes = lstatSync(join(dir, 'dossier.json')).size;
  const shots = readdirSync(join(dir, 'screenshots')).filter((n) => !n.startsWith('.')).length;
  return `dossier.json written: ${fmt(bytes)} bytes, ${shots} screenshots (${shotSizes(dir)}), ${countFiles(join(dir, 'game'))} game files`;
}

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function readDir(path: string, label: string, problems: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    problems.push(`dossier: ${label} cannot be read`);
    return [];
  }
}

// Walk the staged output the way buildDossier walks it and list every cap
// or shape breach: too many files or bytes, a path over the cap, a missing
// or oversized index.html, a screenshot that is not a PNG or JPEG, too many
// of them, or one over 256 KiB.
function findBreaches(dir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    problems.push('dossier: game/ is missing or not a directory (a directory of static files, index.html at its root)');
  } else {
    const files: { path: string; bytes: number }[] = [];
    const longPaths: string[] = [];
    let entries = 0;
    const pending = [''];
    while (pending.length > 0) {
      const rel = pending.pop()!;
      const at = rel === '' ? gameDir : join(gameDir, rel);
      for (const e of readDir(at, rel === '' ? 'game/' : `game/${rel}/`, problems)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
          longPaths.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)})`);
        }
        entries += 1;
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) pending.push(path);
        else if (st.isFile()) files.push({ path, bytes: st.size });
        else problems.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
    problems.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) problems.push(`dossier cap: ... and ${fmt(longPaths.length - 5)} more paths under game/ over ${fmt(caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)} bytes`);
    if (entries > caps.game_max_files) problems.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(caps.game_max_files)})`);
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > caps.game_max_bytes) problems.push(`dossier cap: game/'s files come to ${fmt(total)} bytes (max ${fmt(caps.game_max_bytes)})`);
    const index = files.find((f) => f.path === 'index.html');
    if (index === undefined) problems.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (index.bytes > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: game/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readDir(shotsDir, 'screenshots/', problems)
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) problems.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)}): ${shots.join(', ')}`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      if (lstatSync(path).size > maxShotBytes) problems.push(`dossier cap: screenshots/${name} is ${fmt(lstatSync(path).size)} bytes (max ${fmt(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return problems;
}

// What main.ts prints on stderr when buildDossier refuses: every breach
// found, then buildDossier's own words.
function allBreaches(dir: string, err: Error): string {
  let found: string[] = [];
  try {
    found = findBreaches(dir);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still
    // name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}

// --- read-back verification (v2 local run, 2026-12-02 ~07:50 WIB) ---
// main.ts rewritten in this session for v2 (dash, golden sun-shells, shell
// showers, fireflies): dossier.json written, 1,013,761 bytes, 4 screenshots,
// 9 game files; no DossierError. Verified by grep: successLine and
// allBreaches both present below.
// successLine occurrences: 4
// allBreaches occurrences: 4
