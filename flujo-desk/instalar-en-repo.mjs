#!/usr/bin/env node
// Installs (or updates) the Desk workflow in one or more repos:
// the "Flujo de trabajo con Desk" section of .github/copilot-instructions.md and the
// /empezar, /ticket, /revision, /cerrar and /imputar prompts in .github/prompts/,
// and the AI cost script in .github/desk/coste-ia.mjs.
// It never commits or pushes: it only writes files and says what changed.
//
//   node flujo-desk/instalar-en-repo.mjs [--comprobar] [--proyecto=<id>] <repo> [<repo>...]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const START = "<!-- desk:inicio";
const END = "<!-- desk:fin -->";
const PROMPT_MARK = "<!-- desk:prompt";
const COST_MARK = "AI usage and cost of one Desk ticket";

const args = process.argv.slice(2);
const dryRun = args.includes("--comprobar");
const forcedId = args.find((a) => a.startsWith("--proyecto="))?.split("=")[1];
const repos = args.filter((a) => !a.startsWith("--"));
if (!repos.length) repos.push(process.cwd());

const projects = readFileSync(path.join(HERE, "proyectos.tsv"), "utf8")
  .trim()
  .split("\n")
  .slice(1)
  .map((l) => l.split("\t"))
  .map(([repo, proyecto, identificador, id]) => ({ repo, proyecto, identificador, id }));

const fill = (text, p) =>
  text.replaceAll("{{PROYECTO}}", p.proyecto).replaceAll("{{IDENTIFICADOR}}", p.identificador).replaceAll("{{ID}}", p.id);

function repoName(dir) {
  try {
    const url = execFileSync("git", ["-C", dir, "remote", "get-url", "origin"], { encoding: "utf8" }).trim();
    return url.replace(/\.git$/, "").split(/[/:]/).pop();
  } catch {
    return null;
  }
}

function write(file, content, changes) {
  const before = existsSync(file) ? readFileSync(file, "utf8") : null;
  if (before === content) return;
  changes.push(`${before === null ? "crea" : "actualiza"} ${file}`);
  if (dryRun) return;
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}

let failed = false;
for (const repo of repos) {
  const dir = path.resolve(repo);
  console.log(`\n▶ ${dir}`);
  if (!existsSync(path.join(dir, ".git"))) {
    console.error("  ✗ No es un repositorio git");
    failed = true;
    continue;
  }
  const name = repoName(dir);
  const p = forcedId ? projects.find((x) => x.id === forcedId) : projects.find((x) => x.repo === name);
  if (!p) {
    console.error(`  ✗ No sé qué proyecto de Desk corresponde a "${name ?? path.basename(dir)}". Añádelo a flujo-desk/proyectos.tsv o usa --proyecto=<id>.`);
    failed = true;
    continue;
  }
  console.log(`  Proyecto de Desk: ${p.proyecto} (id ${p.id})`);
  const changes = [];
  const skipped = [];

  // 1. Section in .github/copilot-instructions.md, replaced between markers or appended.
  const instrFile = path.join(dir, ".github", "copilot-instructions.md");
  const section = fill(readFileSync(path.join(HERE, "plantillas", "instrucciones.md"), "utf8"), p).trimEnd();
  let instr = existsSync(instrFile) ? readFileSync(instrFile, "utf8") : "";
  const a = instr.indexOf(START);
  const b = instr.indexOf(END);
  if (a !== -1 && b > a) instr = instr.slice(0, a) + section + instr.slice(b + END.length);
  else instr = (instr.trimEnd() ? instr.trimEnd() + "\n\n" : "") + section + "\n";
  write(instrFile, instr, changes);

  // 2. Prompts: only overwrite files that we generated before.
  const promptsDir = path.join(HERE, "plantillas", "prompts");
  for (const f of readdirSync(promptsDir).filter((f) => f.endsWith(".prompt.md"))) {
    const target = path.join(dir, ".github", "prompts", f);
    if (existsSync(target) && !readFileSync(target, "utf8").includes(PROMPT_MARK)) {
      skipped.push(`${target} ya existe y no lo generó este script: no se toca`);
      continue;
    }
    write(target, fill(readFileSync(path.join(promptsDir, f), "utf8"), p), changes);
  }

  // 3. AI cost script, copied so every person runs the same version from the repo.
  const costTarget = path.join(dir, ".github", "desk", "coste-ia.mjs");
  const costSrc = readFileSync(path.join(HERE, "coste-ia.mjs"), "utf8");
  if (existsSync(costTarget) && !readFileSync(costTarget, "utf8").includes(COST_MARK)) {
    skipped.push(`${costTarget} ya existe y no lo generó este script: no se toca`);
  } else write(costTarget, costSrc, changes);

  // 4. A pointer from AGENTS.md / CLAUDE.md, if they exist.
  for (const f of ["AGENTS.md", "CLAUDE.md"]) {
    const file = path.join(dir, f);
    if (!existsSync(file)) continue;
    const text = readFileSync(file, "utf8");
    if (text.includes("Flujo de trabajo con Desk")) continue;
    write(file, text.trimEnd() + "\n\nFlujo de trabajo con Desk: ver la sección correspondiente en .github/copilot-instructions.md.\n", changes);
  }

  for (const c of changes) console.log(`  ${dryRun ? "·" : "✓"} ${c}`);
  for (const s of skipped) console.log(`  ⚠ ${s}`);
  if (!changes.length) console.log("  ✓ Ya estaba al día");
  else if (!dryRun) {
    const files = changes.map((c) => JSON.stringify(path.relative(dir, c.replace(/^(crea|actualiza) /, "")))).join(" ");
    console.log(`  Revisa el diff y haz commit en una rama, por ejemplo:\n    cd "${dir}" && git switch -c 0-flujo-desk && git add ${files} && git commit -m "docs: flujo de trabajo con Desk refs #0"`);
  }
}
if (dryRun) console.log("\n(--comprobar: no se ha escrito nada)");
process.exit(failed ? 1 : 0);
