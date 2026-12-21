import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { ClientEvents } from 'discord.js';
import type { ExtendedClient } from '../types/client.js';
import type { EventHandler } from '../types/event.js';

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
  return new Error(`Invalid event handler in ${file}: ${reason}`);
}

function validateEventHandler(candidate: unknown, file: string): EventHandler {
  if (!isRecord(candidate))
    throw invalid(file, 'default export must be an object');
  if (typeof candidate.name !== 'string' || candidate.name.length === 0) {
    throw invalid(file, 'name must be a non-empty string');
  }
  if (typeof candidate.execute !== 'function') {
    throw invalid(file, 'execute must be a function');
  }
  if (candidate.once !== undefined && typeof candidate.once !== 'boolean') {
    throw invalid(file, 'once must be a boolean when present');
  }
  return candidate as unknown as EventHandler;
}

export async function loadEvents(dir: string): Promise<EventHandler[]> {
  const events: EventHandler[] = [];
  for (const file of await collectFiles(dir, loaderExtension())) {
    const mod = (await import(pathToFileURL(file).href)) as {
      default?: unknown;
    };
    events.push(validateEventHandler(mod.default, file));
  }
  return events;
}

export function registerEvents(
  client: ExtendedClient,
  events: EventHandler[],
): void {
  for (const event of events) {
    const listener = (...args: ClientEvents[typeof event.name]) =>
      event.execute(client, ...args);
    if (event.once) {
      client.once(event.name, listener);
    } else {
      client.on(event.name, listener);
    }
  }
}
