import type { Collection } from 'discord.js';
import type { Services } from '../services/index.js';
import type { Logger } from '../utils/logger.js';
import type { Command } from './command.js';

declare module 'discord.js' {
  interface Client {
    commands: Collection<string, Command>;
    services: Services;
    logger: Logger;
  }
}

export type ExtendedClient = import('discord.js').Client;
