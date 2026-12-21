import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Collection } from 'discord.js';
import type { Command } from '../types/command.js';

function loaderExtension(): string {
  return path.extname(fileURLToPath(import.meta.url));
}

async function collectFiles(dir: string, ext: string): Promise<string[]> {
  const files: string[] = [];
  const entries = await readdir(dir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name.startsWith('_')) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(fullPath, ext)));
    } else if (entry.isFile()) {
      if (entry.name.endsWith('.d.ts')) continue;
      if (path.extname(entry.name) !== ext) continue;
      files.push(fullPath);
    }
  }
  return files;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function invalid(file: string, reason: string): Error {
  return new Error(`Invalid command in ${file}: ${reason}`);
}

function validateCommand(candidate: unknown, file: string): Command {
  if (!isRecord(candidate))
    throw invalid(file, 'default export must be an object');
  const data = candidate.data;
  if (!isRecord(data) || typeof data.toJSON !== 'function') {
    throw invalid(file, 'data must provide a toJSON() method');
  }
  let json: unknown;
  try {
    json = (data.toJSON as () => unknown)();
  } catch {
    throw invalid(file, 'data.toJSON() threw');
  }
  if (!isRecord(json))
    throw invalid(file, 'data.toJSON() must return an object');
  if (typeof json.name !== 'string' || json.name.length === 0) {
    throw invalid(file, 'data.toJSON().name must be a non-empty string');
  }
  if (typeof json.type !== 'number' || !Number.isFinite(json.type)) {
    throw invalid(file, 'data.toJSON().type must be a number');
  }
  if (typeof candidate.execute !== 'function') {
    throw invalid(file, 'execute must be a function');
  }
  if (
    candidate.autocomplete !== undefined &&
    typeof candidate.autocomplete !== 'function'
  ) {
    throw invalid(file, 'autocomplete must be a function when present');
  }
  if (
    candidate.cooldown !== undefined &&
    (typeof candidate.cooldown !== 'number' ||
      !Number.isFinite(candidate.cooldown) ||
      candidate.cooldown < 0)
  ) {
    throw invalid(file, 'cooldown must be a finite number >= 0 when present');
  }
  if (
    candidate.permissions !== undefined &&
    !Array.isArray(candidate.permissions)
  ) {
    throw invalid(file, 'permissions must be an array when present');
  }
  if (candidate.defer !== undefined && typeof candidate.defer !== 'boolean') {
    throw invalid(file, 'defer must be a boolean when present');
  }
  if (
    candidate.ephemeral !== undefined &&
    typeof candidate.ephemeral !== 'boolean'
  ) {
    throw invalid(file, 'ephemeral must be a boolean when present');
  }
  return candidate as unknown as Command;
}

export async function loadCommands(
  dir: string,
): Promise<Collection<string, Command>> {
  const commands = new Collection<string, Command>();
  const keyOwners = new Map<string, string>();
  for (const file of await collectFiles(dir, loaderExtension())) {
    const mod = (await import(pathToFileURL(file).href)) as {
      default?: unknown;
    };
    const command = validateCommand(mod.default, file);
    const json = command.data.toJSON();
    const key = `${json.type}:${json.name}`;
    const existing = keyOwners.get(key);
    if (existing !== undefined) {
      throw new Error(
        `Duplicate command key "${key}" in ${existing} and ${file}`,
      );
    }
    keyOwners.set(key, file);
    commands.set(key, command);
  }
  return commands;
}
