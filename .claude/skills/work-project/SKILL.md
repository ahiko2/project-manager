---
name: work-project
description: Plan a project the user saved on the board, or create it once they pressed Start. The board sends "/work-project <title>" for both.
---
# A new project from the board

Run `node scripts/project.mjs me` for the board. Read `ideas` and find the one of kind `project` with this title. With no title given, take all of them. If there is none, it was created or removed already: say so and stop. What to do depends on its `state` (`docs/board-data.md`), never on the message:

- **`new`: plan it.**
  1. Set `state: "planning"` and `lead` to the first name in `leads` that has no project. Archived projects do not count. If all are taken, add a new name to `leads`.
  2. Start that **lead** with PLAN ONLY, its name, the board slug and the idea's id. It writes the plan to the board.
  3. Check that the idea is `ready` and every part of the plan is there and fits what the user asked. Send it back to the lead if not.
  4. Tell the user in one or two lines that the plan is ready to look at on the board. Create nothing.
- **`planning`:** the lead is at it. If nobody in this chat is, treat it as `new`.
- **`ready`:** it waits for the user. Say so. Only the user sets `start`.
- **`start`: create it.** Follow `/new-project` with the idea's title, and keep its `lead`. Copy `goal` to the project's `description`, and `team`, `teamWhy`, `workflow`, `checks`, `limits` and `brain` to fields of the same name. Add the checks and limits to the app's `CLAUDE.md`, and give the lead the whole plan and the user's own words. Its tickets wait for approval as always: Start approves the plan, not the tickets.

If it came as a comment from the board, reply there in one line, then resolve the comment.
