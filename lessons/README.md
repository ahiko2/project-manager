# Lessons

Read before planning, building or reviewing. One line per lesson, newest first. This file is public on GitHub: no names, private text or app data.

The manager updates it at the end of `/work`, from failed reviews, the user's corrections, and the lessons in agents' reports:
1. If a test, lint rule or script can catch it, no note is needed. Fix hub scripts and templates directly. For an app, suggest the test to the user, who decides if it becomes a ticket.
2. If it takes judgment, and it would help in another ticket, add a line: what went wrong, and what to do instead. Most runs add nothing.
3. Merge lines that say the same thing. Delete a line once a rule, script or template covers it, or it is no longer true. Keep at most 20 lines.
4. Remove the bad example from the code too, or the next agent will copy it. In an app, that is also a suggestion for the user.

## Apps
- Prove that a "this never happens" test can fail: cause the problem once in a throwaway copy, such as private text in the log, and see the test catch it.
- To test a failed request, use a closed port or Chromium's `--host-resolver-rules`. Vite answers made-up paths with the normal page, and Playwright's `setOffline` also cuts off the app log.
- In Playwright, `{ name: 'Save' }` also matches longer names that contain it. Add `exact: true`.
- Something that appears after a click must not land where the next click goes. An Undo bar slid under the delete buttons, so repeated taps brought notes back. Try 5 or more quick clicks on one spot, at phone and desktop size.
- When a click swaps one button for another, the second click of a double-click hits the new one. Ignore it, and test with a real double-click. Holding Enter does the same with the keyboard.
- Write helper scripts in Node. Python may not be installed.

## For the manager
- Check what the board can do (`describe_capabilities`) before telling the user it cannot. "Clicks cannot reach the chat" was wrong.
- Build what the user asked for, and only suggest extras. A list and a search nobody asked for were built, then removed.
