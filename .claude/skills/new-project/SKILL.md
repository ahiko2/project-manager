---
name: new-project
description: Create a new app from the hub, or add an existing repo to it. Use when the user wants to start, create or add a project or app.
---
# New project

Run `node scripts/project.mjs me` first. With no board yet, follow `docs/first-run.md`.

1. Get a short name (lowercase letters, digits, hyphens) and one sentence on what the app does. Ask only if you cannot tell.
2. Create it:
   - New web app: `node scripts/project.mjs new <id> --title "<title>" --about "<sentence>"`
   - Not a web app: add `--template none`
   - Somewhere else on disk: add `--path "<absolute folder>"`
   - Existing repo: `node scripts/project.mjs add <id> --path "<folder>" --title "<title>"`
3. Read `docs/board-data.md` and add `projects/<id>` to the board, with `lead` set to the first name in `leads` that has no project. Archived projects (`archivedAt`) do not count. If all are taken, add a new name to `leads`.
4. If this came from a board idea, it must be in state `start` (`/work-project`). Delete that `ideas` document once the project is on the board.
5. Start the project's **lead** on the user's description, with the `LOG` line from `docs/logs.md` first. For an existing repo without app logs, suggest adding them. It decides the team and has a planner write the tickets as `tickets/<id>-<n>` with `status: "backlog"` and `needs: "start"`, each with a first entry in `logs/<id>-<n>`.
6. Stop. Tell the user what was created and which tickets need approval. Do not build anything yet.
