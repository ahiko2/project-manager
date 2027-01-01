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

The board's address is in `hub.config.json`. It is private to your Claude account. Buttons on the board are saved right away, and Claude acts on them the next time you run `/work`.

## Move to another PC
1. Install the Claude app and sign in with the same account.
2. Clone this repo and double-click `setup.cmd`.

Setup downloads each app that has a `remote` in `projects.json`. Apps without one exist only on the PC where they were made. After pushing an app for the first time, run `node scripts/project.mjs sync`, then commit and push the hub.

## Settings (`hub.config.json`)
- `leads`: the lead bots. Each new project gets the next free one.
- `maxWorking`: how many planners, builders and reviewers may work at once, across all projects. Leads come on top.
- `models.<role>`: `inherit`, `opus`, `sonnet` or `haiku`.
- `fixedTeams`: set a team yourself instead of letting the lead decide, for example `{ "test1": { "builder": 1, "reviewer": 1 } }`.
- `approval`: `human` or `auto`, for `start` and `merge`.

## Credits
The workflow borrows ideas from [pstack](https://github.com/cursor/plugins/tree/main/pstack), [Noodle](https://github.com/poteto/noodle) and [Brainmaxxing](https://github.com/poteto/brainmaxxing). No code or text is copied from them.
