// Hand-in script for "The Keeper's Last Light", a point-and-click adventure
// entered in best-point-and-click-game-20261206-2000.
//
// What this file does, in order:
//   1. Works out where the repository lives (the folder holding this file)
//      and where the hand-in goes: /output inside the grader, or the folder
//      named by MAKEFUN_OUTPUT_DIR when run on a developer machine.
//   2. Copies the playable game (game/) and its screenshots (screenshots/)
//      into that folder.
//   3. Asks the vendored make.fun library to summarise the entry as
//      dossier.json, the file the judges read.
//   4. If the library refuses the entry, prints every reason it can find
//      (the library itself stops at the first one) and exits non-zero, so
//      the problem shows up in a local run instead of at submission time.
//
// Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Node 22 runs this TypeScript file directly; there is no build step and
// no package to install, standard library only.

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  writeFileSync,
  type Dirent,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// The folder this file sits in, and the folder the entry is handed in to.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const handInDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own limits (from the competition's gate): only text_max_bytes
// shapes the dossier's bytes. The rest refuse an entry the scorer would
// refuse anyway — more than 4 screenshots, or one over 256 KiB; more than
// 993 entries under game/, or 48 MiB of game files in total, or a path
// under game/ longer than 1000 bytes. game/ is counted next to /output's
// own 1000-entry cap, its screenshots/ and dossier.json.
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

handIn();

function handIn(): void {
  mkdirSync(handInDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(handInDir, 'game'), { recursive: true });
  mkdirSync(join(handInDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(handInDir, 'screenshots'), {
      recursive: true,
    });
  }

  try {
    writeFileSync(join(handInDir, 'dossier.json'), buildDossier(handInDir, limits));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // buildDossier stops at its first refusal. Spell out every one, each
    // with the path and the limit it breaks, and exit 1. The grader keeps
    // a run's output from you, so a local run is where you read this.
    console.error(refusalText(handInDir, err));
    process.exitCode = 1;
  }
}

// ---------------------------------------------------------------------------
// Refusal reporting: the same checks buildDossier makes, all of them at once
// ---------------------------------------------------------------------------

/** A number with thousands separators, for readable sizes and counts. */
function grouped(value: number): string {
  return value.toLocaleString('en-US');
}

/** True when `path` exists and is a directory; false for anything else. */
function isFolder(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

/** The entries of a directory, or an empty list when it cannot be listed. */
function listDir(path: string, problems: string[], shown: string): Dirent[] {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    problems.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

/** The first `count` bytes of a file, for sniffing its magic number. */
function headBytes(path: string, count: number): Buffer {
  const head = Buffer.alloc(count);
  const fd = openSync(path, 'r');
  try {
    readSync(fd, head, 0, count, 0);
  } finally {
    closeSync(fd);
  }
  return head;
}

interface GameScan {
  files: Array<{ rel: string; bytes: number }>;
  folders: string[];
  entries: number;
  totalBytes: number;
  overlong: string[];
  oddballs: string[]; // symlinks and special files, which game/ must not hold
  unreadable: string[];
  perTopFolder: Map<string, number>;
}

function emptyScan(): GameScan {
  return {
    files: [],
    folders: [],
    entries: 0,
    totalBytes: 0,
    overlong: [],
    oddballs: [],
    unreadable: [],
    perTopFolder: new Map(),
  };
}

/**
 * Walk `root` depth-first, filling `scan`: every file with its size, every
 * folder, the entry count the platform uses, and anything over the path
 * length cap. `rel` is the path below game/ walked so far ('' at the root).
 */
function walkGame(root: string, rel: string, scan: GameScan, maxPath: number): void {
  const shown = rel === '' ? 'game/' : `game/${rel}/`;
  const here = rel === '' ? root : join(root, rel);
  for (const entry of listDir(here, scan.unreadable, shown)) {
    const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
    if (Buffer.byteLength(relPath) > maxPath) scan.overlong.push(relPath);
    scan.entries += 1;
    if (rel !== '') {
      const top = relPath.split('/')[0]!;
      scan.perTopFolder.set(top, (scan.perTopFolder.get(top) ?? 0) + 1);
    }
    const full = join(root, relPath);
    let info;
    try {
      info = lstatSync(full);
    } catch {
      scan.oddballs.push(relPath);
      continue;
    }
    if (info.isDirectory()) {
      scan.folders.push(relPath);
      walkGame(root, relPath, scan, maxPath);
    } else if (info.isFile()) {
      scan.files.push({ rel: relPath, bytes: info.size });
      scan.totalBytes += info.size;
    } else {
      scan.oddballs.push(relPath);
    }
  }
}

/** Every problem with the copied game/ folder, one line each. */
function gameProblems(outDir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const gameDir = join(outDir, 'game');
  const maxEntries = caps.game_max_files ?? Infinity;
  const maxBytes = caps.game_max_bytes ?? Infinity;
  const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;

  if (!isFolder(gameDir)) {
    problems.push(
      'dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)',
    );
    return problems;
  }

  const scan = emptyScan();
  walkGame(gameDir, '', scan, maxPath);
  problems.push(...scan.unreadable);
  problems.push(
    ...scan.overlong
      .slice(0, 5)
      .map(
        (p) =>
          `dossier cap: game/${p} is a path of ${grouped(Buffer.byteLength(p))} bytes (max ${grouped(maxPath)})`,
      ),
  );
  if (scan.overlong.length > 5) {
    problems.push(
      `dossier cap: ... and ${grouped(scan.overlong.length - 5)} more paths under game/ over ${grouped(maxPath)} bytes`,
    );
  }
  problems.push(
    ...scan.oddballs.map(
      (p) => `dossier: game/${p} is a symbolic link or special file (game/ holds plain files and directories only)`,
    ),
  );
  if (scan.entries > maxEntries) {
    const busiest = [...scan.perTopFolder.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([top, count]) => `game/${top}/ (${grouped(count)})`);
    problems.push(
      `dossier cap: game/ has ${grouped(scan.entries)} files and directories (max ${grouped(maxEntries)})` +
        (busiest.length > 0 ? `; the most in ${busiest.join(', ')}` : ''),
    );
  }
  if (scan.totalBytes > maxBytes) {
    const biggest = [...scan.files]
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 3)
      .map((f) => `game/${f.rel} (${grouped(f.bytes)} bytes)`);
    problems.push(
      `dossier cap: game/'s files come to ${grouped(scan.totalBytes)} bytes (max ${grouped(maxBytes)}); the largest: ${biggest.join(', ')}`,
    );
  }

  const index = scan.files.find((f) => f.rel === 'index.html');
  if (scan.folders.includes('index.html')) {
    problems.push('dossier: game/index.html is a directory, not the page');
  } else if (index === undefined) {
    problems.push("dossier: game/index.html is missing (the page a browser opens, at game/'s root)");
  } else if (index.bytes > INDEX_HTML_MAX_BYTES) {
    problems.push(
      `dossier cap: game/index.html is ${grouped(index.bytes)} bytes (max ${grouped(INDEX_HTML_MAX_BYTES)})`,
    );
  }
  return problems;
}

/** Every problem with the copied screenshots/ folder, one line each. */
function screenshotProblems(outDir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const shotsDir = join(outDir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(
    caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES,
    DOSSIER_MAX_BYTES,
  );
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  if (!isFolder(shotsDir)) {
    problems.push(
      'dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)',
    );
    return problems;
  }

  const shots = listDir(shotsDir, problems, 'screenshots/')
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
  if (shots.length === 0) {
    problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  }
  if (shots.length > maxShots) {
    problems.push(
      `dossier cap: screenshots/ has ${grouped(shots.length)} files (max ${grouped(maxShots)}): ${shots.join(', ')}`,
    );
  }
  for (const name of shots) {
    const path = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(
        `dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`,
      );
    }
    const size = lstatSync(path).size;
    if (size > maxShotBytes) {
      problems.push(
        `dossier cap: screenshots/${name} is ${grouped(size)} bytes (max ${grouped(maxShotBytes)})`,
      );
    }
    const head = headBytes(path, 8);
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) {
      problems.push(
        `dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`,
      );
    }
  }
  return problems;
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal it can find, then buildDossier's own words. */
function refusalText(outDir: string, err: Error): string {
  let found: string[] = [];
  try {
    found = [...gameProblems(outDir, limits), ...screenshotProblems(outDir, limits)];
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
