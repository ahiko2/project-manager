---
name: push
description: Push finished work to GitHub, so it can be used on another PC.
argument-hint: <project, hub or all>
disable-model-invocation: true
---
# Push to GitHub

Only the user can run this. With nothing named, it means the hub and every project that has a remote.

1. For each repo, check it is on `main`, and list the commits that are not on GitHub yet.
2. Search those commits for passwords, keys, tokens and personal details. If you find any, stop and show the user.
3. `git push origin main`. Never force. If GitHub has newer commits, stop and explain.
4. A project with no remote: ask before creating a repo, and make it private.
5. Say what was pushed.
