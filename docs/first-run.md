# First run on a PC

Do this once, when `node scripts/project.mjs me` shows `"board": null`.

Every PC has its own board and its own apps. Never look for, reuse or read a board made on another PC, even when it belongs to the same Claude account.

If the user says this same PC already had a board, and only `local.json` was lost, ask for that board's link and save it as in step 4 instead of making a new one.

1. Tell the user you are making this PC its own private board. Ask for a short name for the PC, such as "Laptop". Do not use the computer's own name without asking.
2. Create the artifact with `publish_files`, without a slug: `board/index.html` as `index.html`, title `Project board - <PC name>`, icon `Tasks`.
3. Give it its data store with `declare_capabilities`: `{"assets": {}, "desktop": {}, "db": {"rules": [{"path": "", "read": "view", "write": "owner"}]}}`.
4. Save its address: `node scripts/project.mjs board <slug> <url>`.
5. Write `hub/pc` with `key` (the slug) and `name` (the PC name), and `hub/state` with `state: "idle"` and `lastCheck`.
6. Give the user the link. Tell them to install it: in the Claude desktop app, open the board and press "Install the app". The installed app searches the PC for the folder whose `local.json` names this board, and shows an error when there is none. It needs full access for that, which only the user can allow. In a browser the board cannot search, so it asks once whether this is its PC.
7. Ask what they want to build first. The list starts empty. Only if they ask for an app that is on GitHub, run `node scripts/project.mjs get <id> <remote> --title "<title>"` and add `projects/<id>` to this board. Its tickets on the other PC's board stay there.

If an app uses Playwright and its browser is missing, run `npx playwright install chromium` in the app.
