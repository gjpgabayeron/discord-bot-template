import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Client, Events, GatewayIntentBits } from 'discord.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ExtendedClient } from '../types/client.js';
import { loadEvents, registerEvents } from './eventLoader.js';

function eventFixture(extra = ''): string {
  return `export default {
  name: 'interactionCreate',
  async execute() {},
  ${extra}
};\n`;
}

describe('loadEvents', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'event-loader-'));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  async function write(relative: string, contents: string): Promise<string> {
    const fullPath = path.join(dir, relative);
    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, contents);
    return fullPath;
  }

  it('loads valid event handlers', async () => {
    await write('interactionCreate.ts', eventFixture('once: true,'));
    const events = await loadEvents(dir);
    expect(events).toHaveLength(1);
    expect(events[0]?.name).toBe('interactionCreate');
    expect(events[0]?.once).toBe(true);
  });

  it('allows duplicate subscriptions to the same gateway event', async () => {
    await write('one.ts', eventFixture());
    await write('two.ts', eventFixture());
    const events = await loadEvents(dir);
    expect(events).toHaveLength(2);

    const client = new Client({
      intents: [GatewayIntentBits.Guilds],
    }) as ExtendedClient;
    try {
      registerEvents(client, events);
      expect(client.listenerCount(Events.InteractionCreate)).toBe(2);
    } finally {
      client.destroy();
    }
  });

  it('skips _-prefixed files', async () => {
    await write('ok.ts', eventFixture());
    await write(
      '_broken.ts',
      `throw new Error('this file must not be loaded');\n`,
    );
    const events = await loadEvents(dir);
    expect(events).toHaveLength(1);
  });

  it('throws with the file path when name is empty', async () => {
    const file = await write(
      'bad.ts',
      `export default { name: '', async execute() {} };\n`,
    );
    await expect(loadEvents(dir)).rejects.toThrow(file);
  });

  it('throws with the file path when execute is not a function', async () => {
    const file = await write(
      'bad.ts',
      `export default { name: 'interactionCreate', execute: 'nope' };\n`,
    );
    await expect(loadEvents(dir)).rejects.toThrow(file);
  });

  it('throws with the file path when once is not a boolean', async () => {
    const file = await write('bad.ts', eventFixture(`once: 'yes',`));
    await expect(loadEvents(dir)).rejects.toThrow(file);
  });
});
