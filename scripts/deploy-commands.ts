import { fileURLToPath } from 'node:url';
import { REST, Routes } from 'discord.js';
import { loadConfig } from '../src/config.js';
import { loadCommands } from '../src/loaders/commandLoader.js';

const commandsDir = fileURLToPath(new URL('../src/commands', import.meta.url));

let token: string | undefined;
try {
  const config = loadConfig();
  token = config.DISCORD_TOKEN;
  const commands = await loadCommands(commandsDir);
  const body = [...commands.values()].map((command) => command.data.toJSON());

  const rest = new REST({ version: '10' }).setToken(config.DISCORD_TOKEN);
  if (config.GUILD_ID) {
    await rest.put(
      Routes.applicationGuildCommands(config.CLIENT_ID, config.GUILD_ID),
      { body },
    );
    console.log(
      `Registered ${body.length} commands to guild ${config.GUILD_ID}`,
    );
  } else {
    await rest.put(Routes.applicationCommands(config.CLIENT_ID), { body });
    console.log(`Registered ${body.length} commands globally`);
    console.log('Warning: global commands can take up to ~1 hour to appear.');
  }
} catch (error) {
  const raw = error instanceof Error ? error.message : String(error);
  const sanitized = token ? raw.split(token).join('[redacted]') : raw;
  console.error(`Failed to register commands: ${sanitized}`);
  process.exit(1);
}
