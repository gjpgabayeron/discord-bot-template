import { Events } from 'discord.js';
import { routeInteraction } from '../handlers/interactionRouter.js';
import type { EventHandler } from '../types/event.js';

export default {
  name: Events.InteractionCreate,
  async execute(client, interaction) {
    await routeInteraction(client, interaction);
  },
} satisfies EventHandler<Events.InteractionCreate>;
