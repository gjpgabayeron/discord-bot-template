import type { Interaction } from 'discord.js';
import { MessageFlags } from 'discord.js';
import type { ExtendedClient } from '../types/client.js';
import type { Command } from '../types/command.js';
import { handleError } from '../utils/handleError.js';

/** Cooldown expiry timestamps (ms) keyed by `${compositeKey}:${userId}`. In-memory only; lost on restart. */
const cooldowns = new Map<string, number>();

export async function routeInteraction(
  client: ExtendedClient,
  interaction: Interaction,
): Promise<void> {
  const logger = client.logger;
  let command: Command | undefined;
  try {
    if (interaction.isAutocomplete()) {
      const key = `${interaction.commandType}:${interaction.commandName}`;
      command = client.commands.get(key);
      if (command?.autocomplete === undefined) {
        logger.warn(
          `Autocomplete for unknown command ${key}; responding with no choices`,
        );
        await interaction.respond([]).catch(() => undefined);
        return;
      }
      try {
        await command.autocomplete(interaction);
      } catch (error) {
        logger.error(`Autocomplete failed for ${key}`, { error });
        await interaction.respond([]).catch(() => undefined);
      }
      return;
    }

    if (
      !interaction.isChatInputCommand() &&
      !interaction.isContextMenuCommand()
    ) {
      logger.debug(`Ignoring unsupported interaction type ${interaction.type}`);
      return;
    }

    const key = `${interaction.commandType}:${interaction.commandName}`;
    command = client.commands.get(key);
    if (command === undefined) {
      logger.warn(`Unknown command ${key}`);
      return;
    }

    if (command.permissions !== undefined) {
      const allowed =
        interaction.memberPermissions?.has(command.permissions) ?? false;
      if (!allowed) {
        await interaction.reply({
          content: 'You do not have permission to use this command',
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
    }

    if (command.cooldown !== undefined) {
      const cooldownKey = `${key}:${interaction.user.id}`;
      const now = Date.now();
      const expiresAt = cooldowns.get(cooldownKey);
      if (expiresAt !== undefined && now < expiresAt) {
        const seconds = Math.ceil((expiresAt - now) / 1000);
        await interaction.reply({
          content: `Please wait ${seconds}s before using this command again.`,
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      cooldowns.set(cooldownKey, now + command.cooldown * 1000);
    }

    if (
      command.defer === true &&
      !interaction.deferred &&
      !interaction.replied
    ) {
      await interaction.deferReply(
        command.ephemeral === true
          ? { flags: MessageFlags.Ephemeral }
          : undefined,
      );
    }

    await command.execute({
      interaction,
      client,
      services: client.services,
      logger,
    });
  } catch (error) {
    if (
      interaction.isChatInputCommand() ||
      interaction.isContextMenuCommand()
    ) {
      await handleError(error, interaction, command);
    } else {
      logger.error('Interaction routing failed', { error });
    }
  }
}
