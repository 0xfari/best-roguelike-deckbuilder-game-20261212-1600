// Entry point for the make.fun harness (program/v1).
//
// Copies this entry's game/ and screenshots/ into the output directory
// (/output inside the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes
// dossier.json there via the vendored buildDossier, using the scorer's caps.
// Running it twice writes identical bytes: copies are verbatim and the
// dossier builder is deterministic.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const entryDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const scorerCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryIntoOutput(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(entryDir, "game"), join(outputDir, "game"), { recursive: true });
  mkdirSync(join(outputDir, "screenshots"), { recursive: true });
  const shotsDir = join(entryDir, "screenshots");
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outputDir, "screenshots"), { recursive: true });
  }
}

function main(): void {
  copyEntryIntoOutput();
  const dossier = buildDossier(outputDir, scorerCaps);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(`wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${outputDir}`);
}

try {
  main();
} catch (error) {
  console.error(`main.ts: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
