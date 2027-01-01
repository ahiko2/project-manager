// Writes what each agent does to <app>/logs/agent-logs/<agent>.log, from the records Claude Code keeps.
// node scripts/agent-log.mjs hook    run by the hook in .claude/settings.json after every agent step
// node scripts/agent-log.mjs sync    catch up on anything the hook missed
// node scripts/agent-log.mjs board   make short copies for the board's Logs window, and print what is new in them
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { HUB, fromStored, load } from './lib.mjs';
import { execFileSync } from 'node:child_process';

const MAX_LOG = 5e6, MAX_OUTPUT = 12;
const two = (n) => String(n).padStart(2, '0');
const clock = (iso) => { const d = new Date(iso); return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`; };
const stamp = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${clock(iso)}`; };
const took = (ms) => ms < 1000 ? '' : ms < 60000 ? `${Math.round(ms / 1000)}s` : `${Math.floor(ms / 60000)}m ${two(Math.round(ms % 60000 / 1000) % 60)}s`;

// Anything that looks like a password or key is hidden, since short copies of these files go to the private board.
const SECRETS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
  /\b(?:gh[pousr]_|github_pat_|glpat-|sk-|sk_live_|sk_test_|rk_live_|xox[abprs]-|npm_)[\w-]{12,}/g,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, /\bAIza[\w-]{30,}/g, /\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]*/g,
];
const hide = (s) => SECRETS.reduce((t, r) => t.replace(r, '[hidden]'), String(s))
  .replace(/\b(Bearer|Basic)\s+[\w.~+/=-]{8,}/gi, '$1 [hidden]')
  .replace(/(:\/\/[^\s/:@]+:)[^\s/@]+@/g, '$1[hidden]@')
  .replace(/([\w-]*(?:password|passwd|secret|api[_-]?key|access[_-]?key|auth[_-]?token|access[_-]?token)["']?\s*[:=]\s*)("[^"\n]+"|'[^'\n]+'|[^\s"',;]+)/gi, '$1[hidden]');

const slashes = HUB.replaceAll('\\', '/'), esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const anyPath = new RegExp([HUB, slashes, slashes.replace(/^([A-Za-z]):/, (_, d) => `/${d.toLowerCase()}`)].map((p) => `${esc(p)}[\\\\/]?`).join('|'), 'gi');
const clean = (s) => hide(s).replace(anyPath, '').replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').replace(/[\x00-\x08\x0b-\x1f]/g, '');
const line = (s, n = 200) => { const t = clean(s).replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n)}…` : t; };
const block = (s, n) => {
  const rows = clean(s).split('\n').map((r) => r.trimEnd()).filter(Boolean), cut = rows.length - n;
  return [...(cut > 0 ? [`… ${cut} earlier lines`] : []), ...rows.slice(-n)].map((r) => `            | ${r.length > 220 ? `${r.slice(0, 220)}…` : r}\n`).join('');
};
const textOf = (c) => typeof c === 'string' ? c : Array.isArray(c) ? c.filter((x) => x.type === 'text').map((x) => x.text).join('\n') : '';

// Who is this, and for which app? Leads put a LOG line in every brief; older briefs are read as text.
function identify(brief, type, ids) {
  const tag = /^LOG project=(\S+) agent=(\S+)/m.exec(brief);
  const role = /\b(?:[a-z][a-z0-9-]*-)?(planner|builder|reviewer|cleaner)-(\d+)\b/.exec(tag?.[2] ?? brief.slice(0, 400));
  const boss = /^lead-([a-z0-9-]+)$/.exec(tag?.[2] ?? '') || (type === 'lead' || /\bthe lead of project\b/.test(brief)) && /^You are ([A-Z][a-z]+)/m.exec(brief);
  const found = [tag?.[1], /\bproject "?([a-z][a-z0-9-]*)/.exec(brief)?.[1], /worktrees[\\/]+([a-z][a-z0-9-]*)/.exec(brief)?.[1], /projects[\\/]+([a-z][a-z0-9-]*)/.exec(brief)?.[1]];
  const project = found.find((id) => ids.includes(id));
  const agent = boss && !(tag && role) ? `lead-${boss[1].toLowerCase()}` : role ? `${role[1]}-${role[2]}` : null;
  return project && agent ? { project, agent } : null;
}
const ticketIn = (brief, project) => /^LOG .*\bticket=(\S+)/m.exec(brief)?.[1] ?? new RegExp(`\\b${esc(project)}-\\d+\\b`).exec(brief)?.[0];

function describe(name, i, result, failed) {
  const where = (p) => line(p ?? '', 160), flag = failed ? '  FAILED' : '';
  if (name === 'Bash' || name === 'PowerShell') return [`ran       ${line(i.command)}${flag}`, block(result, MAX_OUTPUT)];
  if (name === 'Edit') return [`edited    ${where(i.file_path)}${flag}`, failed ? block(result, 3) : ''];
  if (name === 'Write') return [`wrote     ${where(i.file_path)}  (${String(i.content ?? '').split('\n').length} lines)${flag}`, failed ? block(result, 3) : ''];
  if (name === 'Read') return [`read      ${where(i.file_path)}${flag}`, ''];
  if (name === 'Grep' || name === 'Glob') return [`searched  ${line(i.pattern ?? '', 120)}${i.path ? `  in ${where(i.path)}` : ''}${flag}`, ''];
  if (name === 'Agent') return [`agent     ${line(i.subagent_type ?? 'agent', 30)}: ${line(i.description ?? '', 120)}${flag}`, ''];
  if (name === 'SendMessage') return [`told      ${line(i.summary || i.message || '')}${flag}`, ''];
  if (/db_write$/.test(name)) return [`board     updated ${(Array.isArray(i.ops) ? i.ops : []).map((o) => line(o.path ?? '', 60) + (o.data?.step ? ` "${line(o.data.step, 80)}"` : '')).join(', ')}${flag}`, failed ? block(result, 3) : ''];
  if (/db_(get|list|query)$/.test(name)) return [`board     read ${line(i.path ?? i.collection ?? '', 80)}${flag}`, ''];
  return [`used      ${name.replace(/^mcp__/, '').replaceAll('__', ' ')}${flag}`, failed ? block(result, 3) : ''];
}

// Turns new records into log text. Only the agent's own brief, steps and words are used: records also
// hold copies of the user's private chat, as "queued_command" attachments, and those are left out.
function convert(records, st, who, meta, file, final) {
  let out = '';
  const say = (at, s) => { out += `${clock(at)}  ${s}\n`; st.at = at; };
  const stop = (at, why) => { if (!st.open) return; for (const x of Object.values(st.calls)) say(at, `${describe(x.name, x.input, '', false)[0]}  (did not finish)`); out += `=== STOP   ${stamp(at)}  ${why}${took(Date.parse(at) - Date.parse(st.open)) ? `, ${took(Date.parse(at) - Date.parse(st.open))}` : ''} ===\n\n`; st.open = null; st.calls = {}; };
  const start = (at, brief, again) => {
    stop(st.at ?? at, 'ended without a report');
    const ticket = who.agent.startsWith('lead-') ? '' : ticketIn(brief, who.project), title = again || !meta.description ? line(brief.replace(/^LOG .*$/m, '').replace(/^You are [^.]*\.\s*/, ''), 90) : line(meta.description, 90);
    out += `=== ${again ? 'RESUME' : 'START '} ${stamp(at)}  ${ticket ? `${ticket}  ` : ''}${title} ===\n`;
    if (!again) out += `            full record: ${file}\n`;
    st.open = st.at = at;
  };
  for (const r of records) {
    const at = r.timestamp, c = r.message?.content;
    if (r.type === 'user') {
      const text = textOf(c);
      if (!r.isMeta && text && !st.begun) { st.begun = true; start(at, text, false); }
      else if (r.origin?.kind === 'coordinator' && text) { const m = text.replace(/^[^\n]*sent a message while you were working:\s*/, ''); if (st.open) say(at, `got       ${line(m)}`); else start(at, m, true); }
      for (const x of Array.isArray(c) ? c : []) {
        const call = x.type === 'tool_result' && st.calls[x.tool_use_id];
        if (!call) continue;
        delete st.calls[x.tool_use_id];
        const [head, body] = describe(call.name, call.input, textOf(x.content), x.is_error), t = took(Date.parse(at) - Date.parse(call.at));
        say(at, head + (t ? `  (${t})` : '')); out += body;
      }
    } else if (r.type === 'assistant' && Array.isArray(c)) {
      if (!st.begun) continue;
      for (const x of c) {
        if (x.type === 'text' && x.text.trim()) { if (!st.open) start(at, 'carried on', true); say(at, `said      ${line(x.text, 600)}`); }
        if (x.type !== 'tool_use') continue;
        if (!st.open) start(at, 'carried on', true);
        if (x.name === 'SubagentHandback') { say(at, 'report'); out += block(x.input?.message ?? '', 60); stop(at, 'finished'); }
        else if (x.name !== 'ToolSearch') {
          // Keep only what the log line needs, so the small state file never holds whole files.
          const i = x.input ?? {}, keep = {};
          for (const k of ['command', 'file_path', 'pattern', 'path', 'collection', 'subagent_type', 'description', 'summary', 'message', 'ops', 'content']) if (i[k] !== undefined) keep[k] = typeof i[k] === 'string' && k !== 'content' ? hide(i[k]).slice(0, 2000) : i[k];
          if (keep.content !== undefined) keep.content = '\n'.repeat(String(keep.content).replace(/\n$/, '').split('\n').length - 1);
          if (Array.isArray(keep.ops)) keep.ops = keep.ops.map((o) => ({ path: o.path, data: { step: o.data?.step } }));
          st.calls[x.id] = { name: x.name, input: keep, at };
        }
      }
      if (r.message.stop_reason === 'end_turn') stop(at, 'finished');
    }
  }
  if (final) stop(st.at ?? st.open, 'stopped');
  return out;
}

async function locked(dir, wait, work) {
  const until = Date.now() + wait;
  for (;;) {
    try { mkdirSync(dir); break; } catch (e) {
      if (e.code !== 'EEXIST' && e.code !== 'EPERM') throw e;
      try { if (Date.now() - statSync(dir).mtimeMs > 30000) { rmSync(dir, { recursive: true, force: true }); continue; } } catch {}
      if (Date.now() > until) return false; // another step is writing; the next one catches up
      await sleep(40);
    }
  }
  try { work(); return true; } finally { rmSync(dir, { recursive: true, force: true }); }
}

// Git ignores the logs of every app, without changing the app itself.
function ignore(dir) {
  try {
    const f = join(dir, execFileSync('git', ['-C', dir, 'rev-parse', '--git-path', 'info/exclude'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
    const old = existsSync(f) ? readFileSync(f, 'utf8') : '';
    if (!/^\/logs\/$/m.test(old)) { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, `${old}${old && !old.endsWith('\n') ? '\n' : ''}/logs/\n`); }
    return true;
  } catch { return false; }
}

async function update(file, { final = false, type = '' } = {}) {
  if (!existsSync(file)) return;
  const raw = readFileSync(file, 'utf8'), rows = raw.slice(0, raw.lastIndexOf('\n') + 1).split('\n').slice(0, -1);
  const parse = (s) => { try { return JSON.parse(s); } catch { return {}; } };
  const first = rows.find((s) => { const r = s.includes('"type":"user"') && parse(s); return r && r.type === 'user' && !r.isMeta && textOf(r.message?.content); });
  if (!first) return;
  let meta = {};
  try { meta = JSON.parse(readFileSync(file.replace(/\.jsonl$/, '.meta.json'), 'utf8')); } catch {}
  const apps = load().projects, who = identify(textOf(parse(first).message.content), type || meta.agentType, apps.map((p) => p.id));
  const app = who && fromStored(apps.find((p) => p.id === who.project).path);
  if (!app || !existsSync(app)) return;
  const logs = join(app, 'logs'), state = join(logs, '.state');
  if (!existsSync(state)) { if (!ignore(app)) return; mkdirSync(state, { recursive: true }); mkdirSync(join(logs, 'agent-logs'), { recursive: true }); }
  const id = /agent-(.+)\.jsonl$/.exec(file)[1], stFile = join(state, `${id}.json`), log = join(logs, 'agent-logs', `${who.agent}.log`);
  await locked(join(state, `${who.agent}.lock`), final ? 8000 : 1500, () => {
    let st = { line: 0, uuid: null, calls: {} };
    try { st = JSON.parse(readFileSync(stFile, 'utf8')); } catch {}
    const lastUuid = (n) => { for (let i = n - 1; i >= 0; i--) { const u = parse(rows[i]).uuid; if (u) return u; } return null; };
    // A copied session has the same records in another file, so check we carry on at the same record.
    if (st.uuid && (st.line > rows.length || lastUuid(st.line) !== st.uuid)) { const i = rows.findLastIndex((s) => s.includes(`"uuid":"${st.uuid}"`)); if (i < 0) return; st.line = i + 1; }
    const text = convert(rows.slice(st.line).map(parse), st, who, meta, file, final);
    st.line = rows.length; st.uuid = lastUuid(rows.length);
    if (text) {
      if (existsSync(log) && statSync(log).size > MAX_LOG) renameSync(log, log.replace(/\.log$/, '.old.log'));
      appendFileSync(log, text);
    }
    writeFileSync(stFile, JSON.stringify(st));
  });
}

const mode = process.argv[2];
if (mode === 'hook') {
  // Never disturb the agent: no output, and always a clean exit.
  try {
    let raw = '';
    for await (const part of process.stdin) raw += part;
    const e = JSON.parse(raw);
    if (e.agent_id && /^[\w-]+$/.test(e.agent_id)) {
      const final = e.hook_event_name === 'SubagentStop';
      await sleep(final ? 800 : 150); // the record is written just after the step
      await update(e.agent_transcript_path || join(e.transcript_path.replace(/\.jsonl$/, ''), 'subagents', `agent-${e.agent_id}.jsonl`), { final, type: e.agent_type });
    }
  } catch (err) {
    try { mkdirSync(join(HUB, '.tmp'), { recursive: true }); writeFileSync(join(HUB, '.tmp', 'agent-log-error.txt'), `${new Date().toISOString()} ${err.stack}\n`); } catch {}
  }
} else if (mode === 'sync') {
  const root = join(homedir(), '.claude', 'projects', HUB.replace(/[^A-Za-z0-9]/g, '-')), best = new Map();
  for (const s of existsSync(root) ? readdirSync(root) : []) {
    const dir = join(root, s, 'subagents');
    for (const f of existsSync(dir) ? readdirSync(dir) : []) {
      if (!/^agent-[\w-]+\.jsonl$/.test(f)) continue;
      const file = join(dir, f), size = statSync(file).size, meta = existsSync(file.replace(/\.jsonl$/, '.meta.json')) && readFileSync(file.replace(/\.jsonl$/, '.meta.json'), 'utf8').includes('"description"');
      const old = best.get(f);
      // The same agent can be in two sessions after a fork: take the longest, then the one that names its task.
      if (!old || size > old.size * 1.02 || (size > old.size * 0.98 && meta && !old.meta)) best.set(f, { file, size, meta });
    }
  }
  const begin = (file) => /"type":"user"[^\n]*?"timestamp":"([^"]+)"/.exec(readFileSync(file, 'utf8'))?.[1] ?? '';
  for (const { file } of [...best.values()].map((x) => ({ ...x, at: begin(x.file) })).sort((a, b) => a.at.localeCompare(b.at))) await update(file);
  for (const p of load().projects) { const d = join(fromStored(p.path), 'logs', 'agent-logs'); console.log(`${p.id}\t${existsSync(d) ? readdirSync(d).join(', ') : 'no agent logs yet'}`); }
} else if (mode === 'board') {
  // Steps and results only. Output, file contents and plain looking around stay in the full log on this PC.
  const short = (text) => {
    const out = []; let report = 0;
    for (const row of text.split('\n')) {
      if (row.startsWith('===')) { report = 0; out.push(row); continue; }
      if (/^\d\d:\d\d:\d\d /.test(row)) {
        report = row.endsWith('  report') ? 8 : 0;
        if (!/^\S+ {2}(read|searched|board {5}read|used) /.test(row)) out.push(row.length > 170 ? `${row.slice(0, 170)}…` : row);
      } else if (report > 0) { report--; out.push(row); } else if (/^ +\| +\d+ (passed|failed)\b/.test(row)) out.push(row);
    }
    // Keep the newest work when a log gets long.
    while (out.length > 600) { const next = out.findIndex((r, i) => i && /^=== (START|RESUME)/.test(r)); if (next < 0) { out.splice(0, out.length - 600); break; } out.splice(0, next); }
    return `${out.join('\n')}\n`;
  };
  const dir = join(HUB, '.tmp', 'board-logs'), files = [], publish = [];
  mkdirSync(dir, { recursive: true });
  for (const p of load().projects) {
    const from = join(fromStored(p.path), 'logs', 'agent-logs');
    for (const f of existsSync(from) ? readdirSync(from).sort() : []) {
      if (!/^[a-z0-9-]+\.log$/.test(f)) continue;
      const agent = f.slice(0, -4), name = `${p.id}--${agent}.txt`, to = join(dir, name), text = short(readFileSync(join(from, f), 'utf8')), old = existsSync(to) ? readFileSync(to, 'utf8') : '';
      files.push({ project: p.id, agent, file: `agent-logs/${name}` });
      if (text === old) continue;
      const seen = new Set(old.split('\n'));
      console.log(`## ${p.id} ${agent}\n${text.split('\n').filter((r) => r && !seen.has(r)).join('\n')}\n`);
      writeFileSync(to, text);
      publish.push({ as: `agent-logs/${name}`, path: to });
    }
  }
  const index = join(dir, 'index.json');
  if (publish.length) { writeFileSync(index, JSON.stringify({ at: new Date().toISOString(), files })); publish.push({ as: 'agent-logs/index.json', path: index }); }
  console.log(publish.length ? `Read the lines above, then publish these files to the board:\n${JSON.stringify(publish)}` : 'Nothing new for the board.');
} else { console.error('use hook, sync or board'); process.exit(1); }
