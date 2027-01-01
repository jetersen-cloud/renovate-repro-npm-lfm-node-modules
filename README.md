# Minimal reproduction: npm `lockFileMaintenance` strips `resolved`/`integrity` and skips updates when `node_modules` persists across branches

Minimal reproduction for npm `lockFileMaintenance` reading leftover `node_modules/` left on disk by an earlier branch in the same Renovate run (e.g., via `postUpgradeTasks` running `npm ci` + a test/build tool that writes caches into `node_modules/`).

## Setup

- `package.json` depends on `is-odd` (`3.0.0`, outdated so Renovate processes a regular update branch first) and `ms` (`^2.1.0`, locked at `2.1.2` in `package-lock.json` while `2.1.3` is latest).
- `renovate.json` enables `lockFileMaintenance` and `postUpgradeTasks` (`npm ci` + `node create-cache.mjs`, which waits >1s and creates `node_modules/.cache`, advancing `mtime(node_modules)` past `mtime(node_modules/.package-lock.json)` just like Vite/Vitest/Knip).
- `.github/workflows/renovate.yml` runs `renovatebot/github-action` on `workflow_dispatch` with `RENOVATE_ALLOWED_COMMANDS` permitting those two commands.

## Current behavior

1. Renovate processes `renovate/is-odd-3.x` first and runs `postUpgradeTasks`, leaving gitignored `node_modules/` on disk with `mtime(node_modules) > mtime(node_modules/.package-lock.json)`.
2. `git clean -fd` leaves `node_modules/` behind when switching to `renovate/lock-file-maintenance`.
3. During `lockFileMaintenance`, Renovate deletes `package-lock.json` and runs `npm install --package-lock-only --no-audit --ignore-scripts`.
4. Because `package-lock.json` is absent and `node_modules/` exists with a stale hidden lockfile (`node_modules/.package-lock.json`), `@npmcli/arborist` falls back to walking `node_modules/*/package.json` on disk:
   - `ms` remains stuck at `2.1.2` instead of updating to `2.1.3`.
   - `resolved` and `integrity` are stripped from the `package-lock.json` entries for all packages present in `node_modules/`.

## Expected behavior

During npm `lockFileMaintenance`, `package-lock.json` should be regenerated cleanly from the registry:
- `ms` updates from `2.1.2` to `2.1.3`.
- All entries in `package-lock.json` retain their `resolved` and `integrity` fields.

## Related PR

- Upstream fix: https://github.com/renovatebot/renovate/pull/49368
- Broken `lockFileMaintenance` PR (unmodified Renovate v48.0.4): https://github.com/jetersen-cloud/renovate-repro-npm-lfm-node-modules/pull/5
- Fixed `lockFileMaintenance` PR (with fix): https://github.com/jetersen-cloud/renovate-repro-npm-lfm-node-modules/pull/8
