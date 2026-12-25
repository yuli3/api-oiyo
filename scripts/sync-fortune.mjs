// Copies the fortune engine from oiyo-astro (oiyo.net) into this Worker so the MCP tool, the
// Toss mini-app (tools-oiyo apps/toss-fortune) and oiyo.net give the same score for the same day.
// Run after an oiyo-astro fortune change:  node scripts/sync-fortune.mjs [path/to/oiyo-astro]
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { stripTypeScriptTypes } from "node:module";

export const FORTUNE_FILES = ["periodic", "score"];
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const FORTUNE_DIR = resolve(repoRoot, "src/modules/vendor/fortune");

export function renderFortuneFile(astroDir, name) {
  const source = readFileSync(resolve(astroDir, "src/lib/fortune", `${name}.ts`), "utf8");
  const code = stripTypeScriptTypes(source).replace(/from ["']\.\/([\w-]+)["']/g, 'from "./$1.mjs"');
  return `// GENERATED from oiyo-astro src/lib/fortune/${name}.ts by scripts/sync-fortune.mjs. Do not edit here.\n${code}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const astroDir = resolve(process.argv[2] ?? resolve(repoRoot, "../oiyo-astro"));
  for (const name of FORTUNE_FILES) writeFileSync(resolve(FORTUNE_DIR, `${name}.mjs`), renderFortuneFile(astroDir, name));
  copyFileSync(resolve(astroDir, "src/lib/fortune/zodiac-2027-copy.mjs"), resolve(FORTUNE_DIR, "zodiac-2027-copy.mjs"));
  console.log(`synced fortune engine from ${astroDir}`);
}
