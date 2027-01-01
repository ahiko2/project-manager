# Project manager

One place to create and run all your apps with Claude agents, and a board to watch them. You are at the top. Each project has its own lead, and each lead decides how many agents its project needs.

## Use it
Open this folder in the Claude app (Code tab) and say what you want:
- "Create an app called recipes that saves my recipes". Or press **New project** on the board: you give a title and a description, its lead shows you a plan, and nothing is created until you press **Start project**
- `/status` to ask anything, such as how many projects there are. It changes nothing
- `/work` to pick up everything from the board: approvals, new projects, ideas and comments
- `/add <feature>` to plan something new for an app
- `/approve <ticket>` to let building start
- `/merge <ticket>` to accept finished work
- `/push` to put finished work on GitHub
- "What's the status?"

Your board is private to your Claude account. New projects, ideas and approvals go straight to your Claude chat while it is open. If it was closed, run `/work` there. Comments wait for the next `/work`.

## Start on a new PC
1. Install the Claude app and [Git](https://git-scm.com/downloads), and sign in to both Claude and GitHub.
2. Download this repo: `git clone https://github.com/ahiko2/project-manager.git`
3. Run the setup, in the `setup` folder:
   - **Windows:** double-click `setup.cmd`
   - **Mac:** double-click `setup.command`
   - **Linux:** run `sh setup/setup.sh` in a terminal
4. Open the folder in the Claude app (Code tab), or run `claude` in it, and type `/work`.

**New here?** Claude makes your own private board the first time. You start with no apps and never see anyone else's.

**Moving from another PC?** Sign in to the same Claude account. Claude finds your board and downloads each of your apps that is on GitHub.

## People stay separate
Your Claude account keeps your board private, and `local.json` on your PC lists your apps. That file is never uploaded.

Apps that are not on GitHub exist only on the PC where they were made. After pushing an app for the first time, run `node scripts/project.mjs sync`, then commit and push the hub.

## Logs
Each app keeps its logs in its own `logs` folder on your PC:
- `logs/agent-logs/`: what every agent did, one file per agent, with each start, step and stop. Open a file while an agent works to follow it.
- `logs/app-logs/`: errors, warnings and failed requests while the app runs with `npm run dev`.

The board's **Logs** button shows short copies of the agent logs, kept on your private board. More in `docs/logs.md`.

## Settings (`hub.config.json`)
- `leads`: the lead bots. Each new project gets the next free one.
- `maxWorking`: how many planners, builders and reviewers may work at once, across all projects. Leads come on top.
- `models.<role>`: `inherit`, `opus`, `sonnet` or `haiku`.
- `fixedTeams`: set a team yourself instead of letting the lead decide, for example `{ "test1": { "builder": 1, "reviewer": 1 } }`.
- `approval`: `human` or `auto`, for `start` and `merge`.

## Credits
The workflow borrows ideas from [pstack](https://github.com/cursor/plugins/tree/main/pstack), [Noodle](https://github.com/poteto/noodle) and [Brainmaxxing](https://github.com/poteto/brainmaxxing). No code or text is copied from them.
