#!/usr/bin/env node
// AI usage and cost of one Desk ticket, from the GitHub Copilot agent sessions stored on this computer
// (~/.copilot/session-state). Only reads; it never writes anywhere.
//
// A session is split into turns: from one message of the person to the next. A turn counts for ticket N
// when something in it points at N: "refs #N", a Desk link or tool call for issue N, /empezar N (or
// another command of the flow), the branch "N-..." or, once known, the PR or worktree of that branch.
// Turns that point at several tickets are split equally between them. Turns that point at none count
// for no ticket, so a session reused for weeks only charges the turns of this ticket.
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

// Things that point at a ticket number without doubt (a bare "#N" could be a PR, so it does not count).
const MARKERS = [
  /refs #(\d+)\b/g,
  /desk\.pylondata\.es\/issues\/(\d+)\b/g,
  /\\?"issue_id\\?":\s*\\?"?(\d+)\b/g,
  /\/(?:empezar|revision|cerrar|imputar) #?(\d+)\b/g,
];
// Ticket numbers used as examples in older versions of the flow's instructions, which the agent reads:
// they never count as another ticket of a turn.
const EXAMPLES = new Set(["0", "1505", "1523"]);
// Only these events can point at a ticket; the model's reasoning and replies only repeat what is in them.
const SCANNED = /^\{"type":"(?:user\.message|tool\.execution_(?:start|complete)|external_tool\.(?:requested|completed))"/;
// Branch names "N-two-words", in the places git and gh print them.
const BRANCH = /(?:\[|-b |-B |switch |checkout |--head |origin\/|branch:? )([1-9]\d{0,5}-[a-z][a-z0-9]*(?:-[a-z0-9]+)+)/g;
const PR_URL = /\/pull\/(\d+)\b/;
const WORKTREE = /worktree add -b ([1-9]\d{0,5}-[\w.-]+) (\S+?)[\s;\\"]/g;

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

const emptyUsage = () => ({ calls: 0, input: 0, cacheRead: 0, cacheWrite: 0, output: 0, credits: 0, models: {} });

async function scan(dir) {
  const ws = {};
  try {
    for (const l of readFileSync(path.join(dir, "workspace.yaml"), "utf8").split("\n")) {
      const i = l.indexOf(":");
      if (i > 0) ws[l.slice(0, i).trim()] = l.slice(i + 1).trim();
    }
  } catch {}
  const branchTicket = new Map(); // branch name -> ticket
  const extra = []; // [regexp, ticket] learned from branches: their PR and worktree
  const turns = [];
  let turn = { usage: emptyUsage(), tickets: new Set() };
  const session = emptyUsage();

  const add = (t) => { if (t === ticket || !EXAMPLES.has(t)) turn.tickets.add(t); };
  let branchRe = null; // all known branch names, to find them in one pass
  const learnBranch = (b) => {
    const t = b.split("-")[0];
    if (!branchTicket.has(b) && (t === ticket || !EXAMPLES.has(t))) {
      branchTicket.set(b, t);
      branchRe = new RegExp([...branchTicket.keys()].map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
    }
    return t;
  };

  const rl = createInterface({ input: createReadStream(path.join(dir, "events.jsonl")), crlfDelay: Infinity });
  for await (const line of rl) {
    if (line.startsWith('{"type":"hook.')) continue;
    if (line.includes('"session.usage_record"')) {
      let u;
      try { u = JSON.parse(line).data.usage; } catch { continue; }
      const credits = (u.copilotUsage?.totalNanoAiu ?? 0) / 1e9;
      const input = u.inputTokens ?? 0, cr = u.cacheReadTokens ?? 0, cw = u.cacheWriteTokens ?? 0;
      for (const acc of [turn.usage, session]) {
        acc.calls++;
        acc.input += Math.max(input - cr - cw, 0);
        acc.cacheRead += cr;
        acc.cacheWrite += cw;
        acc.output += u.outputTokens ?? 0;
        acc.credits += credits;
        acc.models[u.model ?? "?"] = (acc.models[u.model ?? "?"] ?? 0) + credits;
      }
      continue;
    }
    if (line.startsWith('{"type":"user.message"')) {
      turns.push(turn);
      turn = { usage: emptyUsage(), tickets: new Set() };
    }
    if (!SCANNED.test(line)) continue;
    for (const re of MARKERS) for (const m of line.matchAll(re)) add(m[1]);
    for (const m of line.matchAll(BRANCH)) add(learnBranch(m[1]));
    for (const m of line.matchAll(WORKTREE)) {
      const t = learnBranch(m[1]);
      const base = path.basename(m[2]).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (base.length > 3) extra.push([new RegExp(`[/ ]${base}\\b`), t]);
    }
    if (branchRe) {
      const found = new Set([...line.matchAll(branchRe)].map((m) => branchTicket.get(m[0])));
      const pr = found.size === 1 ? PR_URL.exec(line) : null;
      for (const t of found) {
        add(t);
        if (pr) extra.push([new RegExp(`(?:/pull/|gh pr \\w+ |PR #?|#)${pr[1]}\\b`), t]);
      }
    }
    for (const [re, t] of extra) if (re.test(line)) add(t);
  }
  turns.push(turn);

  const usage = emptyUsage();
  for (const t of turns) {
    if (!t.tickets.has(ticket) || !t.usage.calls) continue;
    const share = 1 / t.tickets.size;
    for (const k of ["calls", "input", "cacheRead", "cacheWrite", "output", "credits"]) usage[k] += t.usage[k] * share;
    for (const [m, c] of Object.entries(t.usage.models)) usage.models[m] = (usage.models[m] ?? 0) + c * share;
  }
  return { id: path.basename(dir), name: ws.name ?? "", repo: ws.repository ?? "", usage, session };
}

const needles = [`refs #${ticket}`, `${ticket}-`, `issues/${ticket}`, `issue_id":${ticket}`, `issue_id\\":${ticket}`, `issue_id":"${ticket}"`, `[#${ticket}]`];
for (const c of ["empezar", "revision", "cerrar", "imputar"]) needles.push(`/${c} ${ticket}`, `/${c} #${ticket}`);

const total = { sessions: [], ...emptyUsage() };
for (const id of readdirSync(root)) {
  const dir = path.join(root, id);
  const events = path.join(dir, "events.jsonl");
  if (!existsSync(events) || statSync(events).mtimeMs < since) continue;
  if (!(await mentions(events, needles))) continue;
  const s = await scan(dir);
  if (!s.usage.calls) continue;
  total.sessions.push({
    sesion: s.id,
    nombre: s.name.replace(/^'|'$/g, "").slice(0, 80),
    repo: s.repo,
    parte: s.session.credits ? Math.round((s.usage.credits / s.session.credits) * 1000) / 1000 : 0,
  });
  for (const k of ["calls", "input", "cacheRead", "cacheWrite", "output", "credits"]) total[k] += s.usage[k];
  for (const [m, c] of Object.entries(s.usage.models)) total.models[m] = (total.models[m] ?? 0) + c;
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
  const usd = (n) => n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  console.log(`Ticket #${ticket}: ${result.sesiones} sesiones de Copilot, ${fmt(result.llamadas)} llamadas al modelo`);
  console.log(`Tokens: ${fmt(result.tokens)} (entrada ${fmt(result.tokens_entrada)}, caché leída ${fmt(result.tokens_cache_lectura)}, caché escrita ${fmt(result.tokens_cache_escritura)}, salida ${fmt(result.tokens_salida)})`);
  console.log(`Coste a tarifa: ${usd(result.usd)} USD (${fmt(result.creditos)} créditos de Copilot)`);
  console.log(`Modelos: ${result.modelos.map((m) => `${m.modelo} ${usd(m.usd)} USD`).join(", ")}`);
  for (const s of result.detalle_sesiones) console.log(`  · ${s.nombre || s.sesion}: ${Math.round(s.parte * 1000) / 10} % de la sesión`);
}
