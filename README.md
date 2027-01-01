# Project manager

One place to create and run all your apps with Claude agents, and a board to watch them. You are at the top. Each project has its own lead, and each lead decides how many agents its project needs.

## Use it
Open this folder in the Claude app (Code tab) and say what you want:
- "Create an app called recipes that saves my recipes"
- `/status` to ask anything, such as how many projects there are. It changes nothing
- `/work` to pick up everything from the board: approvals, new projects, ideas and comments
- `/add <feature>` to plan something new for an app
- `/approve <ticket>` to let building start
- `/merge <ticket>` to accept finished work
- `/push` to put finished work on GitHub
- "What's the status?"

Your board is private to your Claude account. Buttons on the board are saved right away, and Claude acts on them the next time you run `/work`.

## Start on a new PC
1. Install the Claude app and [Git](https://git-scm.com/downloads), and sign in to both Claude and GitHub.
2. Download this repo: `git clone https://github.com/ahiko2/project-manager.git`
3. Double-click `setup.cmd`.
4. Open the folder in the Claude app (Code tab) and type `/work`.

Claude makes this PC its own private board the first time. It starts with no apps.

## One PC, one board
Every PC has its own board, even when you use the same Claude account on all of them. Projects, tickets and agents are never shared between PCs. Install the board as an app from the Claude desktop app: each time it opens, it looks for its project manager folder on that PC, and shows "not found" instead of your projects when it is missing. A browser cannot search your PC, so there the board asks you once.

To use one of your GitHub apps on a second PC, ask Claude there to get it. Its tickets stay on the first PC's board.

## People stay separate
Your Claude account keeps your board private, and `local.json` on your PC lists your apps. That file is never uploaded. Do not copy it to another PC, or both will use the same board.

Apps that are not on GitHub exist only on the PC where they were made. After pushing an app for the first time, run `node scripts/project.mjs sync`, then commit and push the hub.

## Settings (`hub.config.json`)
- `leads`: the lead bots. Each new project gets the next free one.
- `maxWorking`: how many planners, builders and reviewers may work at once, across all projects. Leads come on top.
- `models.<role>`: `inherit`, `opus`, `sonnet` or `haiku`.
- `fixedTeams`: set a team yourself instead of letting the lead decide, for example `{ "test1": { "builder": 1, "reviewer": 1 } }`.
- `approval`: `human` or `auto`, for `start` and `merge`.

## Credits
The workflow borrows ideas from [pstack](https://github.com/cursor/plugins/tree/main/pstack), [Noodle](https://github.com/poteto/noodle) and [Brainmaxxing](https://github.com/poteto/brainmaxxing). No code or text is copied from them.
