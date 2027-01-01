---
name: merge
description: The user approves merging a finished ticket.
argument-hint: <ticket or title>
disable-model-invocation: true
---
# Merge

Only the user can run this.

1. Find the ticket with `needs: "merge"` that the user named. With nothing named, use the one that waits; if several wait, list them and ask which.
2. Set `decision: "merge"` and `decidedAt`, then do step 2 of `/work` for that ticket.
3. Start the project's lead if another approved ticket can now start. Do not push.
