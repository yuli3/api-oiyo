#!/usr/bin/env node
// Copies the strategy-document checker from a sibling oiyo-skills checkout (the source of truth).
// Usage: node scripts/sync-strategy-check.mjs [path-to-oiyo-skills]   (default ../oiyo-skills)
import fs from "node:fs";
import path from "node:path";

const root = process.argv[2] || path.resolve(import.meta.dirname, "..", "..", "oiyo-skills");
const src = path.join(root, "skills/oiyo-strategy-desk/scripts/check-core.mjs");
const dest = path.resolve(import.meta.dirname, "..", "src/modules/vendor/oiyo-skills/strategy-check.mjs");
const header = "// GENERATED: copied from yuli3/oiyo-skills skills/oiyo-strategy-desk/scripts/check-core.mjs by scripts/sync-strategy-check.mjs. Do not edit here.\n";
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, header + fs.readFileSync(src, "utf8"));
console.log(`copied ${src} -> ${dest}`);
