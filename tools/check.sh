#!/bin/sh
# Syntax check for every module. `node --check x.js` skips real parsing of ES modules, so pipe each in as one.
cd "$(dirname "$0")/.." || exit 1
bad=0
for f in src/*.js; do node --input-type=module --check < "$f" || { echo "BAD $f"; bad=1; }; done
[ $bad = 0 ] && echo "all modules parse"
exit $bad
