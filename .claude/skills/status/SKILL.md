---
name: status
description: Answer questions about the board without changing anything - how many projects, who is working, what is waiting for the user, what is stuck. Use for "status?", "how many projects", "what is going on".
---
# Status

Read only. Change nothing on the board or on disk, and start no agents.

1. Get the board from `node scripts/project.mjs me`. Read `projects`, `ideas`, `tickets`, `comments` and `agents` from the board (`docs/board-data.md`).
2. If the user asked something specific, answer just that.
3. Otherwise give, in a few lines: each project with its lead and what it is doing, what waits for the user's yes, new ideas not picked up yet, and anything stuck. Count archived projects (`archivedAt`) apart.
