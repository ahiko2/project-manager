// node scripts/project.mjs new <id> [--title T] [--about A] [--template web|none] [--path DIR]
// node scripts/project.mjs add <id> --path DIR [--title T]
// node scripts/project.mjs list
// node scripts/project.mjs sync     record each app's online address after it is first pushed
// node scripts/project.mjs get <id> <remote> [--title T]   download an app you already have online
// node scripts/project.mjs me       this PC's board and apps
// node scripts/project.mjs board <slug> <url>   save the address of your own board
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { HUB, checkId, die, fromStored, git, gitOk, load, npm, save, toStored } from './lib.mjs';

const { values: opt, positionals: [cmd, id, url] } = parseArgs({
  allowPositionals: true,
  options: { title: { type: 'string' }, about: { type: 'string' }, template: { type: 'string', default: 'web' }, path: { type: 'string' } },
});
const data = load();

if (cmd === 'list') {
  for (const p of data.projects) console.log(`${p.id}\t${p.path}\t${existsSync(fromStored(p.path)) ? 'here' : 'missing'}\t${p.remote ?? 'no remote'}`);
  process.exit();
}
if (cmd === 'me') {
  console.log(JSON.stringify(data));
  process.exit();
}
if (cmd === 'board') {
  if (!/^[0-9a-f-]{36}$/.test(id ?? '') || !/^https:\/\/claude\.ai\/\S+$/.test(url ?? '')) die('give the slug and the claude.ai address of the board');
  if (data.board && data.board.slug !== id) die(`this PC already has a board: ${data.board.url}`);
  data.board = { slug: id, url };
  save(data);
  process.exit();
}
if (cmd === 'sync') {
  for (const p of data.projects) {
    const dir = fromStored(p.path);
    if (existsSync(dir) && gitOk(dir, 'remote', 'get-url', 'origin')) p.remote = git(dir, 'remote', 'get-url', 'origin');
    console.log(`${p.id}\t${p.remote ?? 'no remote'}`);
  }
  save(data);
  process.exit();
}
if (!['new', 'add', 'get'].includes(cmd)) die('use new, add, get, list, sync, me or board');
checkId(id);
if (data.projects.some((p) => p.id === id)) die(`project "${id}" already exists`);

const title = opt.title ?? id;
const dir = resolve(HUB, opt.path ?? join('projects', id));
let remote = null;

if (cmd === 'get') {
  if (!/^(https:\/\/|git@)[\w.@:\/~-]+$/.test(url ?? '')) die('give the online address of the app');
  if (existsSync(dir) && readdirSync(dir).length) die(`${dir} is not empty`);
  git(HUB, 'clone', '-q', '--', url, dir);
  for (const key of ['user.name', 'user.email']) if (gitOk(HUB, 'config', key)) git(dir, 'config', key, git(HUB, 'config', key));
  if (existsSync(join(dir, 'package-lock.json'))) npm(dir, 'ci --no-fund --no-audit');
  remote = url;
} else if (cmd === 'add') {
  if (!opt.path) die('add needs --path');
  if (!existsSync(join(dir, '.git'))) die(`${dir} is not a git repo`);
  if (gitOk(dir, 'remote', 'get-url', 'origin')) remote = git(dir, 'remote', 'get-url', 'origin');
} else {
  if (!['web', 'none'].includes(opt.template)) die('template must be web or none');
  if (existsSync(dir) && readdirSync(dir).length) die(`${dir} is not empty`);
  const existed = existsSync(dir);
  mkdirSync(dir, { recursive: true });
  // The folder was empty or missing, so on failure everything in it came from this run.
  let finished = false;
  process.on('exit', () => {
    if (finished) return;
    for (const f of readdirSync(dir)) rmSync(join(dir, f), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    if (!existed) rmSync(dir, { recursive: true, force: true });
  });
  const about = opt.about ?? '';
  if (opt.template === 'web') {
    cpSync(join(HUB, 'templates', 'web'), dir, { recursive: true });
    renameSync(join(dir, 'gitignore'), join(dir, '.gitignore'));
    const html = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
    const fill = (file, esc) => {
      const f = join(dir, file);
      writeFileSync(f, readFileSync(f, 'utf8').replaceAll('{{ID}}', id).replaceAll('{{TITLE}}', () => esc(title)).replaceAll('{{ABOUT}}', () => esc(about)));
    };
    fill('index.html', html);
    fill('package.json', (s) => s);
    fill('CLAUDE.md', (s) => s);
    fill('tests/smoke.spec.js', (s) => JSON.stringify(s).slice(1, -1).replaceAll("'", "\\'"));
  } else {
    writeFileSync(join(dir, 'CLAUDE.md'), `# ${title}\n\n${about}\n`);
    writeFileSync(join(dir, '.gitignore'), 'node_modules/\nproof/\nlogs/\n');
  }
  git(dir, 'init', '-q', '-b', 'main');
  for (const key of ['user.name', 'user.email']) {
    if (!gitOk(dir, 'config', key) && gitOk(HUB, 'config', key)) git(dir, 'config', key, git(HUB, 'config', key));
  }
  if (opt.template === 'web') {
    try { npm(dir, 'install --no-fund --no-audit'); } catch { die('npm could not install the packages, so the new folder was removed. Check the internet connection and try again.'); }
  }
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', `Start ${id} from the ${opt.template} template`);
  finished = true;
}

data.projects.push({ id, title, path: toStored(dir), remote });
save(data);
console.log(JSON.stringify({ id, title, dir, remote }));
