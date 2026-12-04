// Entry: read the sealed snapshot, fit the radar-6 model on it, rank the pre-token board, and
// write /output/board.json, the dashboard with its data, the screenshots and /output/dossier.json.
//
// Run it the way the grader does, from the entry's directory:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
// The grader runs `node /bot/main.ts` with MAKEFUN_INPUT_DIR=/input and MAKEFUN_OUTPUT_DIR=/output.
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-board.ts';
import { parseSnapshot, buildRadar, boardIssue, dataScript } from './lib/model.ts';

const ROOT = fileURLToPath(new URL('.', import.meta.url));

/** The snapshot's path: the --input flag, the grader's input directory, or the sealed default. */
function inputPath(): string {
  const flag = process.argv.findIndex((a) => a === '--input');
  if (flag >= 0 && process.argv[flag + 1] !== undefined) return process.argv[flag + 1]!;
  if (process.env.MAKEFUN_INPUT_DIR !== undefined) return join(process.env.MAKEFUN_INPUT_DIR, 'snapshot.json');
  if (process.env.RADAR_INPUT !== undefined) return process.env.RADAR_INPUT;
  return '/input/snapshot.json';
}

/** The output directory: the grader's, or the sealed default. */
function outputDir(): string {
  if (process.env.MAKEFUN_OUTPUT_DIR !== undefined) return process.env.MAKEFUN_OUTPUT_DIR;
  if (process.env.RADAR_OUTPUT !== undefined) return process.env.RADAR_OUTPUT;
  return '/output';
}

/** A money figure the way the console prints it. */
function fmtMoney(v: number): string {
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(0)}K`;
  return `$${v.toFixed(0)}`;
}

function main(): void {
  const snapshot = parseSnapshot(readFileSync(inputPath(), 'utf8'));
  const { board, radar } = buildRadar(snapshot);
  const issue = boardIssue(board, snapshot);
  if (issue !== null) throw new Error(issue);

  const out = outputDir();
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'board.json'), JSON.stringify({ rows: board, as_of: radar.as_of, model_version: radar.model_version, board_size: board.length }, null, 2) + '\n');

  const dashSrc = join(ROOT, 'dashboard');
  const dashDst = join(out, 'dashboard');
  if (!existsSync(dashSrc)) throw new Error('no dashboard/ directory in the entry');
  cpSync(dashSrc, dashDst, { recursive: true });
  writeFileSync(join(dashDst, 'zdata.js'), dataScript(radar));

  const shots = readdirSync(join(ROOT, 'screenshots')).filter((f) => /\.(png|jpe?g)$/i.test(f));
  if (shots.length < 3) throw new Error(`screenshots has ${shots.length} images: the entry needs at least 3`);
  const shotDst = join(out, 'screenshots');
  mkdirSync(shotDst, { recursive: true });
  for (const shot of shots) cpSync(join(ROOT, 'screenshots', shot), join(shotDst, shot));

  const dossier = buildDossier(out, {
    text_max_bytes: 65536,
    screenshots: { max: 8, max_bytes: 524288 },
    dashboard: { max_files: 400, max_bytes: 4 * 1024 * 1024 },
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
  const top = board.slice(0, 3).map((r) => `${r.name} ${fmtMoney(r.implied_value_usd)}`).join(', ');
  console.log(`board rows: ${board.length}, watchlist ${radar.watchlist_size}/${snapshot.watchlist.length}, early ${radar.early_size}, live ${radar.live_size}`);
  console.log(`top 3: ${top}`);
  console.log(`size curve: n=${radar.size_curve.n_train} intercept=${radar.size_curve.intercept.toFixed(3)} slope=${radar.size_curve.slope.toFixed(3)} R2=${radar.size_curve.r2.toFixed(3)}`);
  console.log(`odds: coefficients=[${radar.odds.coefficients.map((c) => c.toFixed(3)).join(', ')}]`);
  console.log(`dossier bytes: ${dossier.length}`);
}

main();
