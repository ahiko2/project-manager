---
name: work-idea
description: Turn an idea saved on the board into tickets for the user to approve. The board sends "/work-idea <project>: <title>" when the user presses Add idea.
---
# Plan an idea from the board

1. Read `ideas` on the board and find the one of kind `ticket` with this project and title. With no title given, take all of them, or only those of the named project. If there is none, it was planned already: say so and stop.
2. Follow `/add` with the idea's title and details. Plan only these ideas. Do not merge, build or start other tickets.
3. Delete each idea once its tickets exist.
4. If it came as a comment from the board, reply there in one line with the new tickets, then resolve the comment.
