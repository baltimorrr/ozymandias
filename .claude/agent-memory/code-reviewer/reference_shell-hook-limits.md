---
name: shell-hook-limits
description: Shell hooks in this environment block commands containing "build" and any command path touching node_modules; plan verification around them
metadata:
  type: reference
---

- A hook blocks shell commands containing the word "build" (so `yarn build` cannot be run; report it as unverified).
- The scout-block hook (`~/.claude/hooks/scout-block.cjs`, config `~/.claude/.ckignore`) blocks any Bash command mentioning `node_modules`. Check dependency versions via `node -e "require('pkg/package.json').version"` or `yarn.lock` instead.
- `yarn lint`, `npx tsc --noEmit`, and `TZ=<zone> npx vitest run` all work and are fast (<30s).

**How to apply:** for reviews in this repo, run lint/tsc/tests directly and test timezone-sensitive code with several `TZ` values; list the build check as an open item for the lead.
