---
name: work
description: Run the board. Picks up approvals, comments and ideas, starts each project's lead, and merges approved work. Use for "work on the board", "continue", "go" or a scheduled check.
---
# Work the board

With ticket names after `/work` (the board sends this when the user approves tickets or sends one back), do only those tickets: merge, start or rework each one as its fields say right now, with the same rules and the same limit of agents. If a ticket's approval is gone, the user undid it, so leave it. If it came as a comment from the board, reply there in one line when the work has started or is merged, then resolve the comment.

If the user typed a question after `/work`, answer it first, from what you read in step 1.

Run `node scripts/project.mjs me` for the user's board and projects; with no board yet, follow `docs/first-run.md`. Read `hub.config.json`, `docs/board-data.md` and `lessons/README.md`. Then repeat this pass until nothing can move:

1. **Check in.** Call `watch` on the board, so its buttons reach this chat. Run `node scripts/agent-log.mjs sync`, which fills any gaps in the agent logs. Set `hub/state` to `working` with the current time. Read `projects`, `ideas`, `tickets`, `comments` and `agents`. Skip archived projects (`archivedAt`). If one has no `lead`, give it a free one. An agent marked working that nobody started in this session is stale: inspect its worktree, then have its lead resume or restart the ticket.
2. **Merge.** For tickets with `decision: "merge"`:
   `node scripts/ticket.mjs merge <project> <ticket> <reviewedSha>`
   - Success: run the app's tests in the main copy. If they pass, set `done` and run `node scripts/ticket.mjs clean <project> <ticket>`. If they fail, set `needs: "answer"`, explain, and start nothing else in that project.
   - "main has moved": its lead has a builder rebase it, then it is reviewed again. The old approval no longer counts.
3. **New projects.** For an idea of kind `project`, use `/work-project`. It is planned first, and created only after the user pressed Start.
4. **Leads.** For each project with something to do (ticket ideas, comments, `decision: "rework"`, approved tickets that can start, or finished work to review), start its **lead**, all in one message so projects run side by side. Start each brief with its log line, such as `LOG project=weather agent=lead-pico` (`docs/logs.md`). Give each its name, project, board slug, what the user asked, and its slots. The slots of all leads together never exceed `maxWorking`; give more to projects with more tickets ready to run.
   - If a lead returns agents for you to start, start them, and send it their reports.
   - Delete an idea once its tickets exist.
5. When a lead finishes, give its slots to another lead that can use them.

Take each role's model from `models` in `hub.config.json`; for `inherit`, leave it out.

When nothing can move, update `lessons/README.md` as it describes, and commit it in the hub if it changed (never push). Then put the new agent logs on the board (`docs/logs.md`), set `hub/state` to `idle`, and tell the user what finished, what needs them, what is stuck, and any new lesson in one line. Do not wait in a loop for approvals.
