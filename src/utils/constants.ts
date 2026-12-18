import { homedir } from 'node:os';
import { join } from 'node:path';
import { PlutonConfig } from './types';

/** Minimum Window Size */
export const MINIMUM_SIZE = {
  width: 60,
  height: 16,
};

/** Message when no AI provider is setup */
export const SET_AI_PROVIDER_MESSAGE = 'Press Enter to set up your AI provider';

/** Paths to model provider information */
export const PLUTON_DIR = join(homedir(), 'pluton');
export const CONFIG_DIR = join(PLUTON_DIR, 'config.json');
export const CREDENTIALS_DIR = join(PLUTON_DIR, 'credentials.json');

/** Empty pluton config */
export const EMPTY_CONFIG: PlutonConfig = { version: 1, providers: {} };
