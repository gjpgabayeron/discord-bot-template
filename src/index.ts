import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Client, GatewayIntentBits } from 'discord.js';
import { loadConfig } from './config.js';
import { loadCommands } from './loaders/commandLoader.js';
import { loadEvents, registerEvents } from './loaders/eventLoader.js';
import { createServices } from './services/index.js';
import type { ExtendedClient } from './types/client.js';
import { createLogger } from './utils/logger.js';

const config = loadConfig();
const logger = createLogger(config.LOG_LEVEL);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    // Add intents below as needed, keeping to least privilege:
    // GatewayIntentBits.GuildMessages,
    // GatewayIntentBits.MessageContent,
  ],
}) as ExtendedClient;
client.logger = logger;

// Process safety handlers are registered before loading anything or logging in.
let shuttingDown = false;
async function shutdown(): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info('Shutting down…');
  try {
    await Promise.race([
      Promise.resolve(client.destroy()),
      new Promise<void>((resolve) => setTimeout(resolve, 5000)),
    ]);
  } catch (error) {
    logger.error('Error during shutdown', { error });
  }
  process.exit(0);
}
process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', { error: reason });
});
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', { error });
  try {
    client.destroy();
  } catch {
    // Best effort only; the process is exiting regardless.
  }
  process.exit(1);
});

// Under tsx the entry point is src/index.ts (siblings live in ../), while
// the built output is dist/index.js (siblings live in ./). Support both.
function siblingDir(name: string): string {
  const sourceLayout = fileURLToPath(new URL(`../${name}/`, import.meta.url));
  return existsSync(sourceLayout)
    ? sourceLayout
    : fileURLToPath(new URL(`./${name}/`, import.meta.url));
}

const commandsDir = siblingDir('commands');
const eventsDir = siblingDir('events');

client.commands = await loadCommands(commandsDir);
client.services = createServices(config);

const events = await loadEvents(eventsDir);
registerEvents(client, events);
logger.info(`Loaded ${events.length} events`);

await client.login(config.DISCORD_TOKEN);
