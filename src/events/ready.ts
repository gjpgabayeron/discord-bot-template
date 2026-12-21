import { Events } from 'discord.js';
import type { EventHandler } from '../types/event.js';

export default {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    client.logger.info(`Loaded ${client.commands.size} commands`);
    client.logger.info(`Services: ${Object.keys(client.services).join(', ')}`);
    client.logger.info(`Logged in as ${client.user?.tag ?? '(unknown user)'}`);
  },
} satisfies EventHandler<Events.ClientReady>;
