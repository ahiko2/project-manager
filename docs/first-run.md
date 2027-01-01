# First run for a new user

Do this once, when `node scripts/project.mjs me` shows `"board": null`.

1. Tell the user you are making their own private board.
2. Create the artifact with `publish_files`, without a slug: `board/index.html` as `index.html`, title `Project board`, icon `Tasks`.
3. Give it its data store with `declare_capabilities`: `{"assets": {}, "db": {"rules": [{"path": "", "read": "view", "write": "owner"}]}}`.
4. Save its address: `node scripts/project.mjs board <slug> <url>`.
5. Write `hub/state` with `state: "idle"`, `user` and `lastCheck`.
6. Give the user the link, and ask what they want to build first.

Never use another user's board, even if its address is in this repo.
