import { appendFileSync, existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Saves what goes wrong while the app runs on this PC to logs/app-logs/app.log, which git ignores.
// It only works with `npm run dev`. Nothing of it is in the release files, and nothing leaves the PC.
const PATH = '/__app-log';

// Runs in the page before any app code.
function inPage(path) {
  const send = window.fetch.bind(window);
  let left = 200; // a loop that keeps failing must not fill the disk
  const log = (level, text, stack) => {
    if (left-- > 0) send(path, { method: 'POST', keepalive: true, body: JSON.stringify({ level, text: String(text).slice(0, 2000), stack: String(stack || '').slice(0, 4000) }) }).catch(() => {});
  };
  const show = (x) => { if (x instanceof Error) return `${x.name}: ${x.message}`; if (typeof x === 'string') return x; try { return JSON.stringify(x); } catch { return String(x); } };
  log('INFO', `Opened ${location.pathname}`);
  addEventListener('error', (e) => {
    if (e.target !== window) log('ERROR', `Could not load ${e.target.src || e.target.href || e.target.tagName}`);
    else log('ERROR', e.message, e.error?.stack);
  }, true);
  addEventListener('unhandledrejection', (e) => log('ERROR', `Not handled: ${show(e.reason)}`, e.reason?.stack));
  for (const [name, level] of [['error', 'ERROR'], ['warn', 'WARN']]) {
    const old = console[name];
    console[name] = (...all) => { old.apply(console, all); log(level, all.map(show).join(' '), all.find((x) => x instanceof Error)?.stack); };
  }
  window.fetch = (...all) => {
    const answer = send(...all), what = () => {
      const method = (all[1]?.method || all[0]?.method || 'GET').toUpperCase();
      try { const u = new URL(all[0]?.url || all[0], location.href); return `${method} ${u.origin}${u.pathname}`; } catch { return `${method} to an unreadable address`; }
    };
    answer.then((r) => { if (!r.ok) log('WARN', `${what()} answered ${r.status}`); }, (e) => {
      // An app stops a request on purpose when it is no longer needed, or when it gives up waiting. Neither is an error by itself.
      if (e?.name === 'TimeoutError') log('WARN', `${what()} took too long`);
      else if ((all[1]?.signal || all[0]?.signal)?.aborted) log('INFO', `${what()} was stopped by the app`);
      // The browser repeats an unreadable address in its message, and that can hold what the user typed.
      else log('WARN', what().endsWith('unreadable address') ? what() : `${what()} failed: ${show(e)}`);
    });
    return answer;
  };
}

export default function appLog() {
  if (process.env.APP_LOG === 'off') return null;
  let file;
  const two = (n) => String(n).padStart(2, '0');
  const write = (level, text, stack = '') => {
    try {
      const d = new Date(), at = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
      // Web addresses lose the part after "?", which can hold what the user typed. It may contain spaces, so a message from the page loses the rest of its line.
      const plain = (s) => String(s).replace(/\x1b\[[0-9;]*m/g, '').replace(/[\x00-\x09\x0b-\x1f]/g, ' ');
      const short = (s) => plain(s).replace(/(https?:\/\/[^\s?#"')]+)[?#][^\s"')]*/g, '$1');
      const clean = (s) => text.startsWith('Server: ') ? short(s) : plain(s).replace(/(https?:\/\/[^\s?#"')]+)[?#].*/g, '$1 …');
      const rows = short(stack).split('\n').map((r) => r.trim()).filter((r) => r.startsWith('at ') || /@https?:/.test(r)).slice(0, 8);
      if (existsSync(file) && statSync(file).size > 2e6) renameSync(file, file.replace(/\.log$/, '.old.log'));
      appendFileSync(file, `${at}  ${level.padEnd(5)}  ${clean(text).replace(/\n/g, ' ')}\n${rows.map((r) => `            | ${r}\n`).join('')}`);
    } catch { /* a full disk must not stop the app */ }
  };
  return {
    name: 'app-log',
    apply: 'serve',
    config: () => ({ server: { watch: { ignored: ['**/logs/**'] } } }),
    configureServer(server) {
      const dir = join(server.config.root, 'logs', 'app-logs');
      mkdirSync(dir, { recursive: true });
      file = join(dir, 'app.log');
      write('INFO', '=== App started ===');
      const old = server.config.logger.error;
      // Vite repeats the page's own errors here, and those are saved already.
      server.config.logger.error = (text, options) => { if (!/\[(?:console\.|Unhandled )/.test(text)) write('ERROR', `Server: ${text}`, options?.error?.stack); old(text, options); };
      server.middlewares.use(PATH, (req, res) => {
        // Only this app's own page may write here.
        if (req.method !== 'POST' || req.headers['sec-fetch-site'] !== 'same-origin') { res.statusCode = 403; res.end(); return; }
        let body = '';
        req.setEncoding('utf8');
        req.on('data', (part) => { body += part; if (body.length > 20000) req.destroy(); });
        req.on('end', () => {
          try { const m = JSON.parse(body); write(['INFO', 'WARN', 'ERROR'].includes(m.level) ? m.level : 'INFO', m.text, m.stack); } catch { /* not a log line */ }
          res.statusCode = 204; res.end();
        });
      });
    },
    transformIndexHtml: () => [{ tag: 'script', children: `(${inPage})(${JSON.stringify(PATH)})`, injectTo: 'head-prepend' }],
  };
}
