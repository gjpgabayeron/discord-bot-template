# discord-bot-template

A small, opinionated [discord.js](https://discord.js.org/) v14 bot template in
TypeScript. Create a new bot with GitHub's **Use this template** button, then
own the copy outright: generated bots do not depend on this template and
improvements propagate manually (copy or cherry-pick). Domain vocabulary lives
in [GLOSSARY.md](./GLOSSARY.md); key decisions are in
[docs/adr/](./docs/adr/).

## Quick start

Post-clone checklist:

1. `pnpm install`
2. Copy `.env.example` to `.env` and fill in `DISCORD_TOKEN` and `CLIENT_ID`
   (optionally `GUILD_ID`)
3. Update `name` in `package.json` (starts as `discord-bot-template`)
4. `pnpm commands:register`
5. `pnpm dev`

You should see the bot log the loaded command and event counts, the service
names, and its tag. Try `/ping` in your server.

## Prerequisites

- Node.js 24 LTS (pinned in `.nvmrc`; `engines` requires `>=24`)
- pnpm 12.14.0 (pinned via `packageManager` in `package.json` — Corepack
  users get it automatically)
- A Discord application (Developer Portal) with a bot user. No privileged
  gateway intents are required by default; the bot requests only the
  `Guilds` intent.

## Environment variables

Configuration is validated once at startup with zod; every invalid or missing
key is listed in one error. `.env` is loaded via `dotenv` (`src/config.ts`)
under `tsx`, built Node, and the deploy script alike.

| Variable        | Required | Default        | Notes                                                                 |
| --------------- | -------- | -------------- | --------------------------------------------------------------------- |
| `DISCORD_TOKEN` | yes      | —              | Bot token from the Developer Portal. Never commit `.env`.             |
| `CLIENT_ID`     | yes      | —              | Discord application (client) ID.                                    |
| `GUILD_ID`      | no       | —              | When set, commands register to this guild only (near-instant).      |
| `LOG_LEVEL`     | no       | `info`         | One of `debug`, `info`, `warn`, `error`.                              |
| `NODE_ENV`      | no       | `development`  | One of `development`, `production`, `test`.                           |

## Project structure

```text
src/
├── index.ts                 # entry point: config, client, loaders, login
├── config.ts                # .env loading + zod validation
├── types/                   # Command, EventHandler, client augmentation
├── loaders/                 # filesystem loaders (commands, events)
├── handlers/
│   └── interactionRouter.ts # the only place interactions are handled
├── commands/                # one file per command (ping, user-info shipped)
├── events/                  # one file per gateway event subscribed to
├── services/                # instantiated capabilities (http shipped)
└── utils/                   # logger, handleError
scripts/
└── deploy-commands.ts       # registers application commands with Discord
```

Loaders load; only the router handles. Commands are keyed by
`${type}:${name}` (see ADR 0001), so a slash command and a context-menu
command may share a name without colliding.

## Adding a command

Create one file in `src/commands/` (subdirectories are organization only) and
export a `Command` as the default export. No other file changes:

```ts
import { SlashCommandBuilder } from 'discord.js';
import type { Command } from '../types/command.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('hello')
    .setDescription('Says hello'),
  async execute({ interaction }) {
    await interaction.reply('Hello!');
  },
};

export default command;
```

Then run `pnpm commands:register`. Optional fields on `Command`:

| Field           | Purpose                                                                 |
| --------------- | ----------------------------------------------------------------------- |
| `autocomplete`  | Handler for autocomplete interactions on this command.                  |
| `cooldown`      | Seconds before the same user can run it again (per user, global).       |
| `permissions`   | Every listed permission is required or the reply is denied ephemerally. |
| `defer`         | Defer the reply before `execute` runs.                                  |
| `ephemeral`     | Makes the deferred reply ephemeral.                                     |
| `errorMessage`  | Overrides the generic "Something went wrong." error reply.              |

Cooldowns live in an in-memory map: the expiry is set before `execute` runs
(so a failing command still consumes its cooldown), and all cooldown state is
lost on restart. There is no sweep in v1; the map grows by one entry per
command/user pair.

Loader rules: files and directories starting with `_`, hidden files, and
`.d.ts` files are skipped. An invalid command shape throws at startup with
the file path; two files producing the same `${type}:${name}` key throw
naming both files.

## Adding an event

Create one file in `src/events/` exporting an `EventHandler` as the default
export. Multiple handlers may subscribe to the same gateway event:

```ts
import { Events } from 'discord.js';
import type { EventHandler } from '../types/event.js';

export default {
  name: Events.GuildMemberAdd,
  async execute(client, member) {
    client.logger.info(`${member.user.tag} joined`);
  },
} satisfies EventHandler<Events.GuildMemberAdd>;
```

Set `once: true` for one-shot handlers (like the shipped `ready`).

## Adding a service

Services are instantiated capabilities created once at startup and exposed on
`client.services` (and as `ctx.services` in commands). To add one:

1. Create `src/services/<name>.ts` exporting a `create<Name>Service(...)`
   factory and its interface.
2. Add the field to the `Services` interface and instantiate it in
   `createServices` in `src/services/index.ts`.

The shipped HTTP service wraps global `fetch` with an optional `baseUrl`, a
10s timeout (`AbortSignal.timeout`), JSON parsing (`post` sends
`application/json`; empty/204 bodies resolve `undefined`), and errors that
include status and body for non-2xx responses:

```ts
const user = await services.http.get<unknown>('/users/123');
```

## Scripts

| Script                  | What it does                                                        |
| ----------------------- | ------------------------------------------------------------------- |
| `pnpm dev`              | Run with `tsx watch` (no build step).                               |
| `pnpm build`            | Compile `src/` to `dist/` (test files excluded).                    |
| `pnpm start`            | Run the built bot: `node dist/index.js`.                            |
| `pnpm commands:register`| Deploy application commands (guild-scoped if `GUILD_ID` is set).    |
| `pnpm lint`             | Biome check (format + lint) over `src/` and `scripts/`.             |
| `pnpm format`           | Format those sources in place.                                      |
| `pnpm run format:check` | Verify formatting without writing (CI runs this).                   |
| `pnpm run typecheck`    | `tsc --noEmit` over `src/` and `scripts/`.                          |
| `pnpm run test`         | Vitest: loader and config suites.                                   |

## Deployment

The bot is a plain Node process. Register commands once (guild registration
is near-instant; global registration can take up to ~1 hour to appear), then:

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

Set the environment variables from the table above in the hosting
environment. A minimal Dockerfile:

```dockerfile
FROM node:24-alpine
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod=false
COPY . .
RUN pnpm build
CMD ["node", "dist/index.js"]
```

Run `pnpm commands:register` from an environment that has the real
`DISCORD_TOKEN`/`CLIENT_ID` (the deploy script runs the TypeScript sources
via `tsx`; it never uses `dist/`).

## Non-goals

Deliberately out of scope for v1: sharding, internationalization, dashboards,
plugin systems, prefix (message) commands, a database layer, selfbots,
serverless deployment, and a scaffolder CLI (see ADR 0002). The template adds
one service and one command kind at a time; anything heavier belongs in the
generated bot, not here.

## Changelog

Template changes are recorded in [CHANGELOG.md](./CHANGELOG.md). `discord.js`
upgrades are deliberate, exact-version template releases with a changelog
entry; generated bots pick them up manually or not at all.
