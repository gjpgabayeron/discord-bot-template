import type { ClientEvents } from 'discord.js';
import type { ExtendedClient } from './client.js';

export interface EventHandler<
  K extends keyof ClientEvents = keyof ClientEvents,
> {
  name: K;
  once?: boolean;
  execute(client: ExtendedClient, ...args: ClientEvents[K]): Promise<void>;
}
