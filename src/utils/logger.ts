export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface Logger {
  debug(message: string, meta?: unknown): void;
  info(message: string, meta?: unknown): void;
  warn(message: string, meta?: unknown): void;
  error(message: string, meta?: unknown): void;
}

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function formatMeta(meta: unknown): string {
  if (meta === undefined) return '';
  if (meta instanceof Error) return `\n${meta.stack ?? meta.message}`;
  try {
    const json = JSON.stringify(
      meta,
      (_key, value: unknown) =>
        value instanceof Error
          ? { name: value.name, message: value.message, stack: value.stack }
          : value,
      2,
    );
    return json === undefined ? `\n${String(meta)}` : `\n${json}`;
  } catch {
    return `\n${String(meta)}`;
  }
}

export function createLogger(level: LogLevel): Logger {
  const threshold = LEVEL_ORDER[level];
  const write = (name: LogLevel, message: string, meta?: unknown): void => {
    if (LEVEL_ORDER[name] < threshold) return;
    const line = `[${name.toUpperCase()}] ${message}${formatMeta(meta)}`;
    if (name === 'error' || name === 'warn') {
      console.error(line);
    } else {
      console.log(line);
    }
  };
  return {
    debug: (message, meta) => write('debug', message, meta),
    info: (message, meta) => write('info', message, meta),
    warn: (message, meta) => write('warn', message, meta),
    error: (message, meta) => write('error', message, meta),
  };
}
