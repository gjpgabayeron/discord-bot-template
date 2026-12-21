import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadCommands } from './commandLoader.js';

function commandFixture(name: string, type: number, extra = ''): string {
  return `export default {
  data: { toJSON: () => ({ type: ${type}, name: ${JSON.stringify(name)} }) },
  async execute() {},
  ${extra}
};\n`;
}

describe('loadCommands', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'command-loader-'));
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

  it('keys commands by the type:name composite so same-name commands of different types do not collide', async () => {
    await write('ping.ts', commandFixture('ping', 1));
    await write('ping-user.ts', commandFixture('ping', 2));
    const commands = await loadCommands(dir);
    expect([...commands.keys()].sort()).toEqual(['1:ping', '2:ping']);
  });

  it('loads commands recursively from subdirectories', async () => {
    await write('nested/deep/ping.ts', commandFixture('ping', 1));
    const commands = await loadCommands(dir);
    expect(commands.has('1:ping')).toBe(true);
  });

  it('skips _-prefixed files and directories, hidden files, and .d.ts files', async () => {
    await write('ping.ts', commandFixture('ping', 1));
    const bomb = `throw new Error('this file must not be loaded');\n`;
    await write('_broken.ts', bomb);
    await write('_private/broken.ts', bomb);
    await write('.hidden.ts', bomb);
    await write('types.d.ts', bomb);
    const commands = await loadCommands(dir);
    expect([...commands.keys()]).toEqual(['1:ping']);
  });

  it('throws naming both files on duplicate composite keys', async () => {
    const first = await write('a/ping.ts', commandFixture('ping', 1));
    const second = await write('b/ping.ts', commandFixture('ping', 1));
    const error = await loadCommands(dir).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    const message = (error as Error).message;
    expect(message).toContain(first);
    expect(message).toContain(second);
  });

  it('throws with the file path when execute is not a function', async () => {
    const file = await write(
      'bad.ts',
      `export default { data: { toJSON: () => ({ type: 1, name: 'bad' }) }, execute: 42 };\n`,
    );
    await expect(loadCommands(dir)).rejects.toThrow(file);
  });

  it('throws with the file path on a negative cooldown', async () => {
    const file = await write(
      'bad.ts',
      commandFixture('bad', 1, 'cooldown: -1,'),
    );
    await expect(loadCommands(dir)).rejects.toThrow(file);
  });

  it('throws with the file path on non-array permissions', async () => {
    const file = await write(
      'bad.ts',
      commandFixture('bad', 1, `permissions: 'Admin',`),
    );
    await expect(loadCommands(dir)).rejects.toThrow(file);
  });

  it('throws with the file path when data has no toJSON', async () => {
    const file = await write(
      'bad.ts',
      `export default { async execute() {} };\n`,
    );
    await expect(loadCommands(dir)).rejects.toThrow(file);
  });
});
