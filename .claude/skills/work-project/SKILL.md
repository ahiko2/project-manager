---
name: work-project
description: Create a project the user saved on the board, and plan its tickets. The board sends "/work-project <title>" when the user presses New project.
---
# Create a project from the board

1. Read `ideas` on the board and find the one of kind `project` with this title. With no title given, take all of them. If there is none, it was created already: say so and stop.
2. Follow `/new-project` with the idea's title and details. Stop when its tickets wait for approval. Build nothing.
3. If it came as a comment from the board, reply there in one line with what was created, then resolve the comment.
