import { SlashCommandBuilder } from 'discord.js';
import type { Command } from '../types/command.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Replies with round-trip latency'),
  async execute({ interaction }) {
    const reply = await interaction.reply({
      content: 'Pinging…',
      fetchReply: true,
    });
    const latency = reply.createdTimestamp - interaction.createdTimestamp;
    await interaction.editReply(`Pong! Round-trip latency: ${latency}ms`);
  },
};

export default command;
