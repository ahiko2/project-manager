import { execFileSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const HUB = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const die = (msg) => { console.error(`Error: ${msg}`); process.exit(1); };
// Everyone has their own file with their board and projects, so people who share this repo never mix.
const config = (key) => { try { return execFileSync('git', ['-C', HUB, 'config', key], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
export const user = () => {
  const name = (config('hub.user') || config('user.name')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return name || die('no username yet. Run setup.cmd first');
};
export const userFile = () => join(HUB, 'users', `${user()}.json`);
export const load = () => existsSync(userFile()) ? JSON.parse(readFileSync(userFile(), 'utf8')) : { board: null, projects: [] };
export const save = (data) => { mkdirSync(join(HUB, 'users'), { recursive: true }); writeFileSync(userFile(), JSON.stringify(data, null, 2) + '\n'); };
export const checkId = (id) => /^[a-z][a-z0-9-]{0,39}$/.test(id ?? '') ? id : die(`"${id}" must be lowercase letters, digits and hyphens, starting with a letter`);
export const toStored = (abs) => {
  // Inside the hub: relative. Elsewhere in the user's folder: ~/..., so it works under another username.
  const inside = (base) => { const r = relative(base, abs); return r && !r.startsWith('..') && !isAbsolute(r) ? r.replaceAll('\\', '/') : null; };
  const home = inside(homedir());
  return inside(HUB) ?? (home ? `~/${home}` : abs);
};
export const fromStored = (path) => path.startsWith('~/') ? join(homedir(), path.slice(2)) : resolve(HUB, path);
// npm writes this file last, so a half-finished install does not count.
export const installed = (dir) => existsSync(join(dir, 'node_modules', '.package-lock.json'));
export const project = (id) => {
  const p = load().projects.find((x) => x.id === checkId(id));
  return p ? { ...p, dir: fromStored(p.path) } : die(`no project "${id}" for ${user()}`);
};
export const git = (dir, ...args) => {
  try { return execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(); }
  catch (e) { die(`git ${args.join(' ')}: ${(e.stderr || e.message).trim()}`); }
};
export const gitOk = (dir, ...args) => {
  try { execFileSync('git', ['-C', dir, ...args], { stdio: 'ignore' }); return true; } catch { return false; }
};
// npm is a .cmd file on Windows, so it needs a shell. Only fixed commands go here.
export const npm = (dir, command) => execSync(`npm ${command}`, { cwd: dir, stdio: ['ignore', 2, 2] });
