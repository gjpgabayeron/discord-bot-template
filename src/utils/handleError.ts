import type {
  ChatInputCommandInteraction,
  ContextMenuCommandInteraction,
} from 'discord.js';
import { MessageFlags } from 'discord.js';
import type { Command } from '../types/command.js';

export async function handleError(
  error: unknown,
  interaction: ChatInputCommandInteraction | ContextMenuCommandInteraction,
  command?: Command,
): Promise<void> {
  const logger = interaction.client.logger;
  logger.error('Command execution failed', {
    error,
    command: interaction.commandName,
    guildId: interaction.guildId,
    userId: interaction.user.id,
  });

  const content = command?.errorMessage ?? 'Something went wrong.';
  try {
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({ content });
    } else {
      await interaction.reply({ content, flags: MessageFlags.Ephemeral });
    }
  } catch (replyError) {
    logger.error('Failed to send error reply', {
      error: replyError,
      command: interaction.commandName,
      guildId: interaction.guildId,
      userId: interaction.user.id,
    });
  }
}
