# Project manager

One place to create and run all your apps with a team of Claude agents, and a board to watch them.

## Use it
Open this folder in the Claude app (Code tab) and say what you want:
- "Create an app called recipes that saves my recipes"
- `/work` to act on your approvals and keep building
- "What's the status?"

The board's address is in `hub.config.json`. It is private to your Claude account. Buttons on the board are saved right away, and Claude acts on them the next time you run `/work`.

## Move to another PC
1. Install the Claude app and sign in with the same account.
2. Clone this repo and double-click `setup.cmd`.

Setup downloads each app that has a `remote` in `projects.json`. Apps without one exist only on the PC where they were made. After pushing an app for the first time, run `node scripts/project.mjs sync`, then commit and push the hub.

## Settings (`hub.config.json`)
- `agents.<role>.count`: how many of each. 1 to 4 builders is sensible.
- `maxWorking`: limit across all projects.
- `agents.<role>.model`: `inherit`, `opus`, `sonnet` or `haiku`.
- `projectOverrides`: for example `{ "test1": { "builder": 1 } }`.
- `approval`: `human` or `auto`, for `start` and `merge`.

## Credits
The workflow borrows ideas from [pstack](https://github.com/cursor/plugins/tree/main/pstack), [Noodle](https://github.com/poteto/noodle) and [Brainmaxxing](https://github.com/poteto/brainmaxxing). No code or text is copied from them.
