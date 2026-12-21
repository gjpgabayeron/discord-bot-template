import type { Config } from '../config.js';
import type { HttpService } from './http.js';
import { createHttpService } from './http.js';

export interface Services {
  http: HttpService;
}

export function createServices(config: Config): Services {
  // The config parameter stays even though the shipped HTTP service does not
  // use it yet; services added later may read from it.
  void config;
  return {
    http: createHttpService(),
  };
}
