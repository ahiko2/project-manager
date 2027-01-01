// node scripts/ticket.mjs start <project> <ticket>        make or reuse the ticket's working copy
// node scripts/ticket.mjs merge <project> <ticket> <sha>  merge exactly the reviewed commit
// node scripts/ticket.mjs clean <project> <ticket>        remove the working copy after the merge
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { HUB, checkId, die, git, gitOk, installed, npm, project } from './lib.mjs';

const [cmd, pid, tid, sha] = process.argv.slice(2);
if (!['start', 'merge', 'clean'].includes(cmd)) die('use start, merge or clean');
const p = project(pid);
checkId(tid);
const branch = `ticket/${tid}`;
const tree = join(HUB, 'worktrees', p.id, tid);
const hasBranch = gitOk(p.dir, 'show-ref', '--verify', '--quiet', `refs/heads/${branch}`);

if (cmd === 'start') {
  if (!existsSync(tree)) {
    mkdirSync(dirname(tree), { recursive: true });
    git(p.dir, 'worktree', 'prune');
    if (hasBranch) git(p.dir, 'worktree', 'add', tree, branch);
    else git(p.dir, 'worktree', 'add', '-b', branch, tree, 'main');
  }
  if (existsSync(join(tree, 'package-lock.json')) && !installed(tree)) npm(tree, 'ci --no-fund --no-audit');
  console.log(JSON.stringify({ path: tree, branch, head: git(tree, 'rev-parse', 'HEAD') }));
}

if (cmd === 'merge') {
  if (!/^[0-9a-f]{40}$/.test(sha ?? '')) die('give the full 40-character reviewed commit');
  if (!hasBranch) die(`no branch ${branch}`);
  if (git(p.dir, 'rev-parse', branch) !== sha) die('the branch has changed since the review. Review it again.');
  if (existsSync(tree) && git(tree, 'status', '--porcelain')) die('the working copy has uncommitted changes');
  if (git(p.dir, 'branch', '--show-current') !== 'main') die(`${p.dir} is not on main`);
  if (git(p.dir, 'status', '--porcelain')) die(`${p.dir} has uncommitted changes`);
  if (gitOk(p.dir, 'merge-base', '--is-ancestor', sha, 'main')) die('there is nothing to merge');
  if (!gitOk(p.dir, 'merge-base', '--is-ancestor', 'main', sha)) die('main has moved since this branch started. Rebase, then review again.');
  git(p.dir, 'merge', '--no-ff', '-q', '-m', `Merge ${tid}`, sha);
  console.log(JSON.stringify({ merged: sha, main: git(p.dir, 'rev-parse', 'HEAD') }));
}

if (cmd === 'clean') {
  if (git(p.dir, 'branch', '--show-current') !== 'main') die(`${p.dir} is not on main, so nothing was removed`);
  if (hasBranch && !gitOk(p.dir, 'merge-base', '--is-ancestor', branch, 'main')) die(`${branch} is not merged, so nothing was removed`);
  if (existsSync(tree)) {
    if (git(tree, 'status', '--porcelain')) die('the working copy has uncommitted changes, so nothing was removed');
    git(p.dir, 'worktree', 'remove', '--force', tree); // --force only covers ignored files: checked clean above
  }
  if (hasBranch) git(p.dir, 'branch', '-d', branch);
  console.log(JSON.stringify({ cleaned: tid }));
}
