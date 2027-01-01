# {{TITLE}}

{{ABOUT}}

- Plain JavaScript with Vite. No framework unless a ticket says so.
- `npm run dev` starts it, `npm test` runs the Playwright tests, `npm run build` makes the release files.
- Tests use the app as a user would: find things by role or label, not by CSS class.
- Show user text with `textContent`, never `innerHTML`.
- It must work with a keyboard, in light and dark mode, and at 375 px wide.
- While `npm run dev` runs, errors, warnings and failed requests are saved in `logs/app-logs/app.log`. Use `console.error` or `console.warn` for real problems, and never log what the user typed or saved. Git ignores `logs/`.
- Work arrives as tickets from the project-manager hub. Save review screenshots in `proof/`, which git ignores.
