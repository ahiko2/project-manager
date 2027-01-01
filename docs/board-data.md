# Board data

The board is an artifact with its own database. Each PC has its own. Its slug is `board.slug` from `node scripts/project.mjs me`.
Load the tools with ToolSearch: `select:mcp__claude-artifacts__db_list,mcp__claude-artifacts__db_get,mcp__claude-artifacts__db_query,mcp__claude-artifacts__db_write,mcp__claude-artifacts__upload_asset`.

Changing a document that exists needs `ifVersion` from your latest read. On a conflict, read again and redo the change; the user may have just clicked something. Use `update` for single fields and `set` only to create. Times are ISO strings in UTC.

| Document | Written by | Fields |
|---|---|---|
| `hub/pc` | manager, once | `key`: the board's slug, `name`: what the user calls this PC. The installed board app looks for a folder whose `local.json` has this slug; a browser asks the user instead |
| `hub/state` | manager | `lastCheck`, `state`: `working` or `idle`, `note` |
| `projects/<id>` | manager, its lead | `title`, `description`, `path`, `remote`, `createdAt`, `lead` (a name from `leads`), `team`: `{planner, builder, reviewer, cleaner}` with a number each, `teamWhy`: one plain sentence |
| `ideas/<auto>` | the board's buttons | `kind`: `ticket` or `project`, `project`, `title`, `details`, `state`: `new`, `at` |
| `tickets/<project>-<n>` | manager, its lead, board buttons | see below |
| `logs/<ticket>` | manager, its lead | `entries`: list of `{at, who, text}`, newest last, keep the last 60 |
| `comments/<auto>` | the board | `ticket`, `text`, `at`, `by`: `you`, `handled`: false. The manager or lead sets `handled: true` |
| `agents/<name>` | that agent | `role`, `project`, `ticket`, `state`: `working` or `idle`, `step`, `updatedAt`. Builders add `file`: the file they are changing. Reviewers add `checked`: how many criteria they have finished, in order |

Agent names: `lead-<name>` for a lead, and `<project>-<role>-<n>` for its team, such as `test1-builder-1`. The board draws the team from `projects/<id>.team`.

## Ticket fields
- `project`, `title`, `goal`, `criteria` (list of strings a reviewer can check), `priority` (1 high, 2 normal, 3 low), `order` (number)
- `status`: `backlog`, `todo`, `wip`, `review`, `done`
- `needs`: `null`, `start` (approve the ticket), `merge` (approve the merge), `answer` (question for the user, in `question`)
- `deps`: ticket ids that must be done first. `touches`: files or folders it is expected to change
- `approvedAt`: set when the user approves the start
- `decision`: `merge` or `rework`, set by the user in review, with `decidedAt`. Clear both to `null` after acting
- `assignee`, `branch`, `reviewedSha`, `failedReviews` (number)
- `proof`: `{summary, tests, shots: [{id, label}]}`; `id` is the `opaque_id` that `upload_asset` returned
- `createdAt`, `updatedAt`

## How a ticket moves
| From | To | When |
|---|---|---|
| backlog (`needs: start`) | todo | the user approves |
| todo | wip | dependencies are done and a builder is free |
| wip | review | the builder reports a commit with passing tests |
| review | wip | the review failed, or the user chose rework |
| review (`needs: merge`) | done | the user approved and `ticket.mjs merge` succeeded |

## What the user sees
The page shows five columns, whose names differ from the stored `status`. Use these names when talking to the user.

| Column | Tickets in it |
|---|---|
| Planned | `backlog` and `todo` that do not need the user, and new ideas |
| Building | `wip` |
| Proving | `review` while it is being checked |
| Needs you | any ticket with `needs` set and no `decision` yet, and approved merges until they are merged |
| Merged | `done` |

The map, the "Working here" list and each bot's computer show `agents/<name>.step`. Keep it short, plain and current: write it at every real step, and at least every two minutes.
