import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';

const KEYS = [
  'DISCORD_TOKEN',
  'CLIENT_ID',
  'GUILD_ID',
  'LOG_LEVEL',
  'NODE_ENV',
] as const;

describe('loadConfig', () => {
  const original: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const key of KEYS) original[key] = process.env[key];
  });

  afterEach(() => {
    for (const key of KEYS) {
      const value = original[key];
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });

  function setEnv(
    values: Partial<Record<(typeof KEYS)[number], string | undefined>>,
  ): void {
    for (const key of KEYS) delete process.env[key];
    for (const [key, value] of Object.entries(values)) {
      if (value !== undefined) process.env[key] = value;
    }
  }

  it('applies defaults for LOG_LEVEL and NODE_ENV', () => {
    setEnv({ DISCORD_TOKEN: 'token', CLIENT_ID: '123' });
    const config = loadConfig();
    expect(config.LOG_LEVEL).toBe('info');
    expect(config.NODE_ENV).toBe('development');
    expect(config.GUILD_ID).toBeUndefined();
  });

  it('returns provided values including optional GUILD_ID', () => {
    setEnv({
      DISCORD_TOKEN: 'token',
      CLIENT_ID: '123',
      GUILD_ID: '456',
      LOG_LEVEL: 'debug',
      NODE_ENV: 'production',
    });
    expect(loadConfig()).toEqual({
      DISCORD_TOKEN: 'token',
      CLIENT_ID: '123',
      GUILD_ID: '456',
      LOG_LEVEL: 'debug',
      NODE_ENV: 'production',
    });
  });

  it('lists every invalid or missing key in one error', () => {
    setEnv({ LOG_LEVEL: 'verbose', NODE_ENV: 'staging' });
    let message = '';
    try {
      loadConfig();
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain('DISCORD_TOKEN');
    expect(message).toContain('CLIENT_ID');
    expect(message).toContain('LOG_LEVEL');
    expect(message).toContain('NODE_ENV');
  });
});
