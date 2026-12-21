import {
  ApplicationCommandType,
  ContextMenuCommandBuilder,
  MessageFlags,
} from 'discord.js';
import type { Command } from '../types/command.js';

const command: Command = {
  data: new ContextMenuCommandBuilder()
    .setName('User Info')
    .setType(ApplicationCommandType.User),
  async execute({ interaction }) {
    const target = interaction.isUserContextMenuCommand()
      ? interaction.targetUser
      : interaction.user;
    await interaction.reply({
      content: [
        `Username: ${target.username}`,
        `ID: ${target.id}`,
        `Account created: ${target.createdAt.toUTCString()}`,
      ].join('\n'),
      flags: MessageFlags.Ephemeral,
    });
  },
};

export default command;
