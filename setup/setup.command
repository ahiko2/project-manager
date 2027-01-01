#!/bin/sh
# Double-click this file on a new Mac.
sh "$(dirname -- "$0")/setup.sh" "$@"
code=$?
printf '\nYou can close this window.\n'
exit $code
