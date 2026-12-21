# AGENTS.md — discord-bot-template

## 1. Project & stack

A personal discord.js v14 bot template (TypeScript, ESM) meant to be copied
with GitHub's "Use this template" and then owned independently. The pinned
toolchain lives in the repo, not in prose: Node version in `.nvmrc`,
`packageManager` and `engines` in `package.json`, exact `discord.js` pin in
`package.json` dependencies. Biome is the sole formatter and linter; Vitest
runs the tests. Canonical vocabulary is in `GLOSSARY.md`; load-bearing
decisions are in `docs/adr/`. Read both before renaming concepts.

## 2. Commands

All commands use pnpm spellings and only scripts that exist in `package.json`:

- `pnpm install --frozen-lockfile` — install exactly what the lockfile pins
- `pnpm dev` — run the bot under `tsx watch`
- `pnpm commands:register` — deploy application commands to Discord
- `pnpm format` / `pnpm run format:check` — format / verify formatting (Biome)
- `pnpm run lint` — Biome check (format + lint)
- `pnpm run typecheck` — `tsc --noEmit` over `src/` and `scripts/`
- `pnpm run test` — Vitest (loader and config suites)
- `pnpm run build` — emit `src/` to `dist/` (tests excluded)
- `pnpm start` — run the built bot with Node

## 3. Working rules

- Preserve the established patterns: loaders load, only the interaction
  router handles. Adding a command is one new file in `src/commands/`; adding
  an event handler is one new file in `src/events/`; adding a service means
  extending the `Services` interface and `createServices` in
  `src/services/index.ts`. Never edit a loader or the router to register a
  new command or event.
- Make the smallest change that satisfies the request. Do not add
  dependencies without disclosing them and getting approval first.
- Never weaken a gate (lint rule, strict flag, test) to make it pass. Report
  pre-existing failures as findings instead of hiding them.
- Skip rules in loaders are load-bearing: files and directories starting
  with `_`, hidden files, and `.d.ts` files are intentionally not loaded.

## 4. Code style & formatting

- `.editorconfig` sets encoding, LF endings, final newline, and 2-space
  indent. Biome formats everything under `src/` and `scripts/`; VS Code
  format-on-save is configured in `.vscode/settings.json`.
- TypeScript is strict with `verbatimModuleSyntax`: use `import type` for
  type-only imports, and `.js` extensions in relative imports (NodeNext
  resolution) even though sources are `.ts`.
- Keep names aligned with `GLOSSARY.md` (Command, Application Command,
  Event Handler, Service, Client). Do not introduce synonyms like "handler"
  for a command or "plugin" for a module.

## 5. Git & branching

- Trunk-based development on `main`: short-lived branches off `main` named
  `feat/…`, `fix/…`, `chore/…`, `docs/…`, or `refactor/…` (lowercase kebab).
  Open a PR when local gates and CI are green, update the branch first, and
  squash-merge as a single commit. Delete the branch after merge.
- Solo exception: small, low-risk changes may commit directly to `main`,
  with gates run first.
- Commit titles follow Conventional Commits, enforced by commitlint
  (`.husky/commit-msg` locally and in CI). PR titles follow the same rule.
- Never rename branches, set up branch protection, or create feature
  branches without explicit instruction. No GitFlow.

## 6. Agent behaviour & ask-before

- Run the gates before claiming work is done, and report any gate not run.
- Stage specific files and show `git status`; never blind-stage (`git add -A`
  style sweeps) and never commit or push without explicit instruction.
- Never bypass hooks (`--no-verify` and relatives).
- Ask first before: installing packages or adding dependencies, overwriting
  existing config, touching secrets or `.env` files, editing the lockfile by
  hand, changing toolchain pins or CI, and any destructive git operation.
- Discord credentials are the owner's. Never ask for a token to be pasted
  into the session; live-Discord verification is the owner's step.

## 7. Verification & handoff

- Verify in this order, reporting exact results: `pnpm run format:check`,
  `pnpm run lint`, `pnpm run typecheck`, `pnpm run test`, `pnpm run build`.
- Credential-free gates are verified by the agent. Anything needing a live
  Discord login (`pnpm dev`, `pnpm commands:register` against the real API)
  is the owner's check with their own token.
- When handing off uncommitted work, suggest one Conventional-Commits title
  for the eventual commit (for example `chore: initial project setup` for a
  first commit) and leave committing to explicit instruction.
