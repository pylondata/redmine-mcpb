#!/usr/bin/env node
// AI usage and cost of one Desk ticket, from the GitHub Copilot agent sessions stored on this computer
// (~/.copilot/session-state). Only reads; it never writes anywhere.
//
// A session belongs to ticket N when it committed on a branch "N-..." or with "refs #N" in the message,
// or when it started on a branch "N-...". A session that worked on several tickets is split between them
// in proportion to its commits for each.
//
//   node coste-ia.mjs <ticket> [--json] [--desde=AAAA-MM-DD] [--carpeta=<session-state>]
import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";

const args = process.argv.slice(2);
const ticket = args.find((a) => /^#?\d+$/.test(a))?.replace("#", "");
if (!ticket) {
  console.error("Uso: node coste-ia.mjs <ticket> [--json] [--desde=AAAA-MM-DD] [--carpeta=<session-state>]");
  process.exit(2);
}
const opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split("=").slice(1).join("=");
const asJson = args.includes("--json");
const since = opt("desde") ? new Date(opt("desde") + "T00:00:00Z").getTime() : Date.now() - 180 * 864e5;
const root = opt("carpeta") ?? path.join(homedir(), ".copilot", "session-state");
if (!existsSync(root)) {
  console.error(`No existe ${root}: en este ordenador no hay sesiones de agente de Copilot.`);
  process.exit(1);
}

const COMMIT = /\[([\w./-]+)(?: \(root-commit\))? ([0-9a-f]{7,40})\] ([^\n\\]*)/g;
const ticketsIn = (branch, message) => {
  const out = new Set();
  const b = /^(?:[\w-]+\/)?(\d+)-/.exec(branch ?? "");
  if (b) out.add(b[1]);
  for (const m of (message ?? "").matchAll(/refs #(\d+)/g)) out.add(m[1]);
  return out;
};

// Streams the file looking for any of the needles, without parsing it.
async function mentions(file, needles) {
  const bufs = needles.map((n) => Buffer.from(n));
  const keep = Math.max(...bufs.map((b) => b.length));
  let tail = Buffer.alloc(0);
  for await (const chunk of createReadStream(file, { highWaterMark: 1 << 20 })) {
    const buf = Buffer.concat([tail, chunk]);
    if (bufs.some((b) => buf.includes(b))) return true;
    tail = buf.subarray(Math.max(0, buf.length - keep));
  }
  return false;
}

async function scan(dir) {
  const ws = {};
  try {
    for (const l of readFileSync(path.join(dir, "workspace.yaml"), "utf8").split("\n")) {
      const i = l.indexOf(":");
      if (i > 0) ws[l.slice(0, i).trim()] = l.slice(i + 1).trim();
    }
  } catch {}
  const usage = { calls: 0, input: 0, cacheRead: 0, cacheWrite: 0, output: 0, credits: 0, models: {} };
  const commits = {}; // ticket -> number of commits
  const commitCalls = new Set();
  const rl = createInterface({ input: createReadStream(path.join(dir, "events.jsonl")), crlfDelay: Infinity });
  for await (const line of rl) {
    if (line.includes('"session.usage_record"')) {
      let u;
      try { u = JSON.parse(line).data.usage; } catch { continue; }
      const credits = (u.copilotUsage?.totalNanoAiu ?? 0) / 1e9;
      const input = u.inputTokens ?? 0, cr = u.cacheReadTokens ?? 0, cw = u.cacheWriteTokens ?? 0;
      usage.calls++;
      usage.input += Math.max(input - cr - cw, 0);
      usage.cacheRead += cr;
      usage.cacheWrite += cw;
      usage.output += u.outputTokens ?? 0;
      usage.credits += credits;
      usage.models[u.model ?? "?"] = (usage.models[u.model ?? "?"] ?? 0) + credits;
    } else if (line.includes('"tool.execution_start"') && line.includes("git commit")) {
      const id = /"toolCallId":"([^"]+)"/.exec(line);
      if (id) commitCalls.add(id[1]);
    } else if (line.includes('"tool.execution_complete"') && commitCalls.size) {
      const id = /"toolCallId":"([^"]+)"/.exec(line);
      if (!id || !commitCalls.has(id[1])) continue;
      for (const m of line.matchAll(COMMIT)) for (const t of ticketsIn(m[1], m[3])) commits[t] = (commits[t] ?? 0) + 1;
    }
  }
  if (!Object.keys(commits).length) for (const t of ticketsIn(ws.branch, ws.name)) commits[t] = 1;
  return { id: path.basename(dir), name: ws.name ?? "", repo: ws.repository ?? "", usage, commits };
}

const total = { sessions: [], calls: 0, input: 0, cacheRead: 0, cacheWrite: 0, output: 0, credits: 0, models: {} };
for (const id of readdirSync(root)) {
  const dir = path.join(root, id);
  const events = path.join(dir, "events.jsonl");
  if (!existsSync(events) || statSync(events).mtimeMs < since) continue;
  // Cheap pre-check: skip sessions that never mention the ticket.
  const ws = existsSync(path.join(dir, "workspace.yaml")) ? readFileSync(path.join(dir, "workspace.yaml"), "utf8") : "";
  const wsHit = new RegExp(`^(branch|name): .*(^|[ /'])${ticket}-|#${ticket}\\b`, "m").test(ws);
  if (!wsHit && !(await mentions(events, [`refs #${ticket}`, `[${ticket}-`, `/${ticket}-`]))) continue;
  const s = await scan(dir);
  const n = s.commits[ticket];
  if (!n) continue;
  const share = n / Object.values(s.commits).reduce((a, b) => a + b, 0);
  total.sessions.push({ sesion: s.id, nombre: s.name.replace(/^'|'$/g, "").slice(0, 80), repo: s.repo, parte: Math.round(share * 100) / 100 });
  for (const k of ["calls", "input", "cacheRead", "cacheWrite", "output", "credits"]) total[k] += s.usage[k] * share;
  for (const [m, c] of Object.entries(s.usage.models)) total.models[m] = (total.models[m] ?? 0) + c * share;
}

const tokens = total.input + total.cacheRead + total.cacheWrite + total.output;
const result = {
  ticket: Number(ticket),
  sesiones: total.sessions.length,
  llamadas: Math.round(total.calls),
  tokens: Math.round(tokens),
  tokens_entrada: Math.round(total.input),
  tokens_cache_lectura: Math.round(total.cacheRead),
  tokens_cache_escritura: Math.round(total.cacheWrite),
  tokens_salida: Math.round(total.output),
  creditos: Math.round(total.credits * 100) / 100,
  usd: Math.round(total.credits) / 100,
  modelos: Object.entries(total.models).sort((a, b) => b[1] - a[1]).map(([modelo, c]) => ({ modelo, usd: Math.round(c) / 100 })),
  detalle_sesiones: total.sessions,
};
if (asJson) console.log(JSON.stringify(result, null, 2));
else if (!result.sesiones) console.log(`No hay sesiones de agente de Copilot del ticket #${ticket} en este ordenador.`);
else {
  const fmt = (n) => n.toLocaleString("es-ES");
  console.log(`Ticket #${ticket}: ${result.sesiones} sesiones de Copilot, ${fmt(result.llamadas)} llamadas al modelo`);
  console.log(`Tokens: ${fmt(result.tokens)} (entrada ${fmt(result.tokens_entrada)}, caché leída ${fmt(result.tokens_cache_lectura)}, caché escrita ${fmt(result.tokens_cache_escritura)}, salida ${fmt(result.tokens_salida)})`);
  console.log(`Coste a tarifa: ${result.usd.toLocaleString("es-ES", { minimumFractionDigits: 2 })} USD (${fmt(result.creditos)} créditos de Copilot)`);
  console.log(`Modelos: ${result.modelos.map((m) => `${m.modelo} ${m.usd.toLocaleString("es-ES", { minimumFractionDigits: 2 })} USD`).join(", ")}`);
}
