# Logs

Every app has two kinds of logs on this PC. Git ignores both, and they are never uploaded.

```
<app>/logs/agent-logs/   what each agent did: lead-pico.log, builder-1.log, reviewer-1.log
<app>/logs/app-logs/     what happens in the app while it runs: app.log
```

## Agent logs
Agents never write these. A hook in `.claude/settings.json` runs `scripts/agent-log.mjs` after every agent step, and it copies the step from Claude Code's own records. Each agent has one file. `START` opens a piece of work, `STOP` closes it, and `RESUME` carries on later in the same file. Passwords and keys are hidden where they can be recognised.

The hook needs to know who the agent is, so **the first line of every brief is**:

```
LOG project=weather agent=weather-builder-1 ticket=weather-4
```

Use the agent's board name. Leave out `ticket` for a lead or planner. Without this line the script has to guess, and the log can be missing.

`node scripts/agent-log.mjs sync` catches up on anything that was missed. `/work` runs it. If logs stop, read `.tmp/agent-log-error.txt`.

## App logs
- **Web apps** from the template have `app-log.js`. While `npm run dev` runs, it saves errors, warnings and failed requests. Tests switch it off with `APP_LOG=off`.
- **An app with its own server, or another kind of app**, writes to the same place. Its planner includes this in the first ticket that adds the server.
- **An app without app logs** gets a ticket for it, which the user approves like any other. For a web app, copy `app-log.js` and `vite.config.js` from `templates/web`, and set `APP_LOG: 'off'` for the tests in `playwright.config.js`.
- Never log passwords, keys, or what the user typed or saved.
