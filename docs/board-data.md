# Board data

The board is an artifact with its own database. Each user has their own. Its slug is `board.slug` from `node scripts/project.mjs me`.
Load the tools with ToolSearch: `select:mcp__claude-artifacts__db_list,mcp__claude-artifacts__db_get,mcp__claude-artifacts__db_query,mcp__claude-artifacts__db_write,mcp__claude-artifacts__upload_asset`.

Changing a document that exists needs `ifVersion` from your latest read. On a conflict, read again and redo the change; the user may have just clicked something. Use `update` for single fields and `set` only to create. Times are ISO strings in UTC.

| Document | Written by | Fields |
|---|---|---|
| `hub/state` | manager | `lastCheck`, `state`: `working` or `idle`, `note` |
| `projects/<id>` | manager, its lead, the board's Archive buttons | `title`, `description`, `path`, `remote`, `createdAt`, `lead` (a name from `leads`), `team`: `{planner, builder, reviewer, cleaner}` with a number each, `teamWhy`: one plain sentence, `workflow`, `checks`, `limits`, `brain`: from its plan, see below, `archivedAt`: set when the user archives a finished project, `null` when it is back. Only the user archives |
| `ideas/<auto>` | the board's buttons | `kind`: `ticket` or `project`, `project`, `title`, `details`, `state`: `new`, `at`. A new project also gets a plan, see below |
| `tickets/<project>-<n>` | manager, its lead, board buttons | see below |
| `logs/<ticket>` | manager, its lead | `entries`: list of `{at, who, text}`, newest last, keep the last 60 |
| `comments/<auto>` | the board | `ticket`, `text`, `at`, `by`: `you`, `handled`: false. The manager or lead sets `handled: true` |
| `agents/<name>` | that agent | `role`, `project`, `ticket`, `state`: `working` or `idle`, `step`, `updatedAt`. Builders add `file`: the file they are changing. Reviewers add `checked`: how many criteria they have finished, in order |

Agent names: `lead-<name>` for a lead, and `<project>-<role>-<n>` for its team, such as `test1-builder-1`. The board draws the team from `projects/<id>.team`.

## The plan of a new project
The user gives a title and a description. The project's lead plans from those two, and the board shows the plan in six cards. Nothing is created until the user presses **Start project**.

| `state` | Set by | Meaning |
|---|---|---|
| `new` | the board | waiting for Claude, also after the user changed the text (`plan` is then `null`) |
| `planning` | manager | `lead` is set, and that lead is writing the plan |
| `ready` | the lead | `plan` is complete and waits for the user |
| `start` | the user only | the user pressed Start, at `startedAt`. Create the project |

Every part of `plan` is written for this project, in plain words. A missing part leaves its card empty, and the user cannot start.

| Field | Card | What to write |
|---|---|---|
| `goal` | Goal | what the user gets out of it, at most 12 words |
| `team`, `teamWhy` | Roles | the numbers, as on a project, and one short sentence on who does what, at most 15 words |
| `workflow` | Workflow | exactly 3 names, one word each, for waiting, building and testing here, such as `["Found", "Fixing", "Proving"]` for bug fixing. The board's first three columns get these names. Needs you and Merged are always there |
| `checks` | Checks | 2 or 3 things that will be proven on every ticket, at most 7 words each. Only what the team can really run |
| `limits` | Limits | 2 or 3 things it will not do, or will ask about first, at most 7 words each. They add to the hub's rules and never loosen them |
| `brain` | Brain | `{title, note}`: what it is built on, such as the starter app or a library, and why or where, at most 12 words |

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
