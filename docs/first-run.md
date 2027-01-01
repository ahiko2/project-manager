# First run on a PC

Do this once, when `node scripts/project.mjs me` shows `"board": null`.

1. Look for a board the user already has: `list_artifacts` with `query: "Project board"`. It counts only if it is marked `mine`, is not deleted, and its data has `hub/state`. Never use a board someone else shared. If several fit, ask which one.

**They have a board**
2. Save it: `node scripts/project.mjs board <slug> <url>`.
3. Read `projects` on it. For each one with a `remote`, run `node scripts/project.mjs get <id> <remote> --title "<title>"`. Tell the user which apps have no online copy: those must be pushed from the PC that has them.
4. Agents shown as working may be running on the other PC. Ask before taking over any ticket in progress.

**They have no board**
2. Tell the user you are making their own private board.
3. Create the artifact with `publish_files`, without a slug: `board/index.html` as `index.html`, title `Project board`, icon `Tasks`.
4. Give it its data store with `declare_capabilities`: `{"assets": {}, "comments": {}, "db": {"rules": [{"path": "", "read": "view", "write": "owner"}]}}`.
5. Save its address as above, and write `hub/state` with `state: "idle"` and `lastCheck`.
6. Give the user the link, and ask what they want to build first.

If an app uses Playwright and its browser is missing, run `npx playwright install chromium` in the app.
