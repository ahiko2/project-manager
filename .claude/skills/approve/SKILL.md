---
name: approve
description: The user approves planned tickets so building can start.
argument-hint: <ticket, title or project>
disable-model-invocation: true
---
# Approve

Only the user can run this, and it approves starting work only, never a merge.

1. Find the tickets with `needs: "start"` that the user named. A project name means all of its tickets that wait to start. With nothing named and more than one waiting, list them and ask which.
2. For each, set `approvedAt` to the current time, `status: "todo"`, `needs: null`, and log it.
3. Start the project's lead as in step 4 of `/work`.
