---
name: new-project
description: Create a new app from the hub, or add an existing repo to it. Use when the user wants to start, create or add a project or app.
---
# New project

1. Get a short name (lowercase letters, digits, hyphens) and one sentence on what the app does. Ask only if you cannot tell.
2. Create it:
   - New web app: `node scripts/project.mjs new <id> --title "<title>" --about "<sentence>"`
   - Not a web app: add `--template none`
   - Somewhere else on disk: add `--path "<absolute folder>"`
   - Existing repo: `node scripts/project.mjs add <id> --path "<folder>" --title "<title>"`
3. Read `docs/board-data.md` and add `projects/<id>` to the board.
4. If this came from a board idea, delete that `ideas` document.
5. Start the **planner** on the user's description. Add its tickets as `tickets/<id>-<n>` with `status: "backlog"` and `needs: "start"`, and a first entry in `logs/<id>-<n>`.
6. Stop. Tell the user what was created and which tickets need approval. Do not build anything yet.
