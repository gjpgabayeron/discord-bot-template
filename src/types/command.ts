import type {
  AutocompleteInteraction,
  ChatInputCommandInteraction,
  ContextMenuCommandBuilder,
  ContextMenuCommandInteraction,
  PermissionResolvable,
  SlashCommandBuilder,
} from 'discord.js';
import type { Services } from '../services/index.js';
import type { Logger } from '../utils/logger.js';
import type { ExtendedClient } from './client.js';

export interface CommandContext {
  interaction: ChatInputCommandInteraction | ContextMenuCommandInteraction;
  client: ExtendedClient;
  services: Services;
  logger: Logger;
}

export interface Command {
  data: SlashCommandBuilder | ContextMenuCommandBuilder;
  execute(ctx: CommandContext): void | Promise<void>;
  autocomplete?(interaction: AutocompleteInteraction): void | Promise<void>;
  /** Seconds before the same user may run this command again. */
  cooldown?: number;
  /** Every listed permission is required. */
  permissions?: PermissionResolvable[];
  /** Defer the reply before `execute` runs. Default false. */
  defer?: boolean;
  /** Applies to the deferred reply only. Error replies are always ephemeral. */
  ephemeral?: boolean;
  /** Overrides the generic error reply shown when `execute` throws. */
  errorMessage?: string;
}
