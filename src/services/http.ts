export interface HttpService {
  get<T>(path: string): Promise<T>;
  post<T>(path: string, body: unknown): Promise<T>;
  request<T>(path: string, init?: RequestInit): Promise<T>;
}

export interface HttpServiceOptions {
  baseUrl?: string;
  timeoutMs?: number;
}

const ABSOLUTE_URL = /^https?:\/\//i;

export function createHttpService(opts: HttpServiceOptions = {}): HttpService {
  const timeoutMs = opts.timeoutMs ?? 10_000;

  async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const url = ABSOLUTE_URL.test(path)
      ? path
      : opts.baseUrl
        ? `${opts.baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
        : path;
    const response = await fetch(url, {
      ...init,
      signal: init?.signal ?? AbortSignal.timeout(timeoutMs),
    });
    const text = await response.text();
    if (!response.ok) {
      throw new Error(
        `HTTP ${response.status} ${response.statusText} for ${path}: ${text}`,
      );
    }
    if (text.length === 0) return undefined as unknown as T;
    try {
      return JSON.parse(text) as T;
    } catch {
      return undefined as unknown as T;
    }
  }

  return {
    get: (path) => request(path),
    post: (path, body) =>
      request(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    request,
  };
}
