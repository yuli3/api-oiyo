// ChatGPT 플러그인 꾸러미 검사 + zip. 사용: node scripts/build-chatgpt-plugin.mjs [--zip]
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MCP_PROFILES } from "../src/modules/mcp-profiles.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "chatgpt-plugin", "oiyo-korea-calculators");
export function checkPlugin(dir = root) {
  const errors = [];
  const plugin = JSON.parse(readFileSync(join(dir, "plugin.json"), "utf8"));
  const mcp = JSON.parse(readFileSync(join(dir, "mcp.json"), "utf8"));
  const ui = plugin.extensions?.["com.openai"]?.interface ?? {};
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(plugin.name)) errors.push("name must be kebab-case");
  if (/mcp|plugin/i.test(`${plugin.name} ${ui.displayName}`)) errors.push("name must not contain MCP or Plugin");
  for (const k of ["websiteURL", "supportURL", "privacyPolicyURL", "termsOfServiceURL"]) if (!/^https:\/\/[^@]+$/.test(ui[k] ?? "")) errors.push(`${k} must be https`);
  const prompts = ui.defaultPrompt ?? [];
  if (prompts.length < 1 || prompts.length > 3) errors.push("1 to 3 starter prompts");
  for (const p of prompts) if (p.length > 128 || p.includes("@")) errors.push(`starter prompt too long or has @: ${p}`);
  for (const k of ["logo", "composerIcon"]) if (!existsSync(join(dir, ui[k] ?? "missing"))) errors.push(`${k} file missing`);
  const skill = plugin.extensions?.["com.openai"]?.onboardingSkill;
  if (!skill || !/^---\nname: .+\ndescription: .+\n---/.test(readFileSync(join(dir, skill), "utf8"))) errors.push("onboarding skill needs name and description");
  const servers = Object.values(mcp.mcpServers ?? {});
  if (servers.length !== 1) errors.push("exactly one MCP server");
  const server = servers[0] ?? {};
  const path = new URL(server.url ?? "https://x/").pathname;
  if (!Object.values(MCP_PROFILES).some((p) => p.paths?.includes(path))) errors.push(`mcp url path ${path} is not a served profile`);
  if (server.extensions?.["com.openai"]?.auth?.type !== "none" || server.headers) errors.push("public server: auth none, no headers");
  return { errors, plugin, path };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { errors, plugin } = checkPlugin();
  if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
  console.log(`ok: ${plugin.name} ${plugin.version}`);
  if (process.argv.includes("--zip")) {
    const out = join(root, "..", `${plugin.name}-${plugin.version}.zip`);
    execFileSync("python3", ["-c", "import shutil,sys;shutil.make_archive(sys.argv[2][:-4],'zip',sys.argv[1])", root, out]);
    console.log(out);
  }
}
