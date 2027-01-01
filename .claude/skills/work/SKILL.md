---
name: work
description: Run the board. Picks up approvals, comments and ideas, assigns builders and reviewers, and merges approved work. Use for "work on the board", "continue", "go" or a scheduled check.
---
# Work the board

Read `hub.config.json`, `docs/board-data.md` and `lessons/README.md`. Then repeat this pass until nothing can move:

1. **Check in.** Set `hub/state` to `working` with the current time. Read `ideas`, `tickets`, `comments` and `agents`. An agent marked working that you did not start in this session is stale: inspect its worktree, then resume or restart its ticket.
2. **User input first.** Act on every `decision`, unhandled comment and new idea.
   - Idea for a ticket: start the planner, add the tickets to Backlog with `needs: "start"`, delete the idea.
   - Idea for a project: use `/new-project`.
   - Comment: answer it in the ticket's log or change the work, then mark it handled.
3. **Merge.** For tickets with `decision: "merge"`:
   `node scripts/ticket.mjs merge <project> <ticket> <reviewedSha>`
   - Success: run the app's tests in the main copy. If they pass, set `done` and run `node scripts/ticket.mjs clean <project> <ticket>`. If they fail, set `needs: "answer"`, explain, and start nothing else in that project.
   - "main has moved": send it to a builder to rebase, then review it again. The old approval no longer counts.
4. **Review.** For each ticket in `review` with no verdict, start a fresh **reviewer**.
   - Pass: upload the screenshots with `upload_asset`, save `proof` and `reviewedSha`, set `needs: "merge"`.
   - Fail: back to `wip`, add 1 to `failedReviews`, and give a builder the exact findings. Record the lesson as `lessons/README.md` describes.
5. **Build.** While there is room, take the highest-priority `todo` ticket with finished dependencies whose `touches` do not overlap running work.
   - It must have `approvedAt`. If not, return it to Backlog with `needs: "start"`.
   - Run `node scripts/ticket.mjs start <project> <ticket>`, set `wip`, `assignee` and `branch`, and start a **builder** with the worktree path it printed.
   - The first ticket of the hub's life runs alone, with 1 builder and 1 reviewer.
6. **Log** every move in `logs/<ticket>`, in one plain sentence.

Start agents that can run side by side in one message. Take `model` from `hub.config.json`; for `inherit`, leave it out. When an agent finishes, set its `agents` document to `idle` if it did not.

When nothing can move, set `hub/state` to `idle`, and tell the user what finished, what needs them, and what is stuck. Do not wait in a loop for approvals.
