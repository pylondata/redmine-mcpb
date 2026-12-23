#!/usr/bin/env node
// Sets up the "desk" MCP server in VS Code (user settings) so GitHub Copilot can work with Desk.
// It builds this repo's server if needed and adds the "desk" entry to the user's mcp.json,
// keeping a backup. The API key is never written: VS Code asks for it the first time and stores it.
//
//   node flujo-desk/configurar-vscode.mjs [--comprobar] [--forzar] [--insiders]
import { execSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const dryRun = args.includes("--comprobar");
const force = args.includes("--forzar");
const app = args.includes("--insiders") ? "Code - Insiders" : "Code";
const fail = (msg) => {
  console.error(`✗ ${msg}`);
  process.exit(1);
};

// 1. Node 20.11 or later.
const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 20 || (major === 20 && minor < 11)) fail(`Hace falta Node.js 20.11 o posterior (tienes ${process.versions.node}).`);
console.log(`✓ Node ${process.versions.node} en ${process.execPath}`);

// 2. Build the server if it is not there yet.
const server = path.join(ROOT, "server", "index.mjs");
if (!existsSync(server)) {
  if (dryRun) console.log(`· Habría que construir el servidor (npm ci && npm run build) en ${ROOT}`);
  else {
    console.log("▶ Construyendo el servidor (npm ci && npm run build)...");
    execSync("npm ci --ignore-scripts --no-audit --no-fund && npm run build", { cwd: ROOT, stdio: "inherit" });
  }
}
if (!dryRun && !existsSync(server)) fail(`No se ha generado ${server}`);
console.log(`✓ Servidor: ${server}`);

// 3. The user's mcp.json.
const userDir =
  process.platform === "darwin"
    ? path.join(homedir(), "Library", "Application Support", app, "User")
    : process.platform === "win32"
      ? path.join(process.env.APPDATA ?? "", app, "User")
      : path.join(homedir(), ".config", app, "User");
const file = path.join(userDir, "mcp.json");

// mcp.json may contain comments and trailing commas (JSONC).
function parseJsonc(text) {
  let out = "";
  for (let i = 0, inStr = false; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      out += c;
      if (c === "\\") out += text[++i] ?? "";
      else if (c === '"') inStr = false;
    } else if (c === '"') {
      inStr = true;
      out += c;
    } else if (c === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i++;
      out += "\n";
    } else if (c === "/" && text[i + 1] === "*") {
      i = text.indexOf("*/", i + 2);
      if (i === -1) break;
      i++;
    } else out += c;
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, "$1"));
}

const entry = {
  type: "stdio",
  command: process.execPath,
  args: [server],
  env: { REDMINE_URL: "https://desk.pylondata.es", REDMINE_API_KEY: "${input:desk-api-key}" },
};
const input = { type: "promptString", id: "desk-api-key", description: "Clave de API de Desk (Mi cuenta → Clave de acceso a la API)", password: true };
const snippet = JSON.stringify({ inputs: [input], servers: { desk: entry } }, null, 2);

const original = existsSync(file) ? readFileSync(file, "utf8") : "";
let config;
try {
  config = original.trim() ? parseJsonc(original) : {};
} catch {
  fail(`No he podido leer ${file}. Ábrelo en VS Code (paleta → "MCP: Open User Configuration") y añade a mano:\n${snippet}`);
}
config.servers ??= {};
config.inputs ??= [];
if (config.servers.desk && !force) {
  const same = JSON.stringify(config.servers.desk) === JSON.stringify(entry);
  console.log(same ? "✓ VS Code ya tiene el servidor desk configurado así" : `⚠ VS Code ya tiene un servidor "desk" distinto. Para cambiarlo por este, vuelve a ejecutar con --forzar.`);
  process.exit(0);
}
config.servers.desk = entry;
if (!config.inputs.some((i) => i.id === "desk-api-key")) config.inputs.push(input);

if (dryRun) {
  console.log(`· Escribiría en ${file}:\n${JSON.stringify(config, null, 2)}`);
  process.exit(0);
}
mkdirSync(userDir, { recursive: true });
if (original) {
  const backup = `${file}.copia-${new Date().toISOString().replace(/[:.]/g, "-")}`;
  copyFileSync(file, backup);
  console.log(`✓ Copia de seguridad: ${backup}${/\/\/|\/\*/.test(original) ? " (tenía comentarios: se han quitado, están en la copia)" : ""}`);
}
writeFileSync(file, JSON.stringify(config, null, 2) + "\n");
console.log(`✓ Servidor "desk" añadido a ${file}`);
console.log(`
Siguiente paso, en VS Code:
  1. Abre el chat de Copilot en modo Agent y, en Herramientas, comprueba que aparece "desk".
  2. La primera vez te pedirá la clave de API de Desk (Mi cuenta → Clave de acceso a la API). VS Code la guarda cifrada.
  3. Prueba: "¿Qué tickets tengo asignados en Desk?"
Para actualizar el servidor más adelante: git pull && npm ci --ignore-scripts && npm run build (en ${ROOT}).`);
