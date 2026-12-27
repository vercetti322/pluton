import { homedir } from 'node:os';
import { join } from 'node:path';
import { PlutonHarness } from './types';

/** supported harnesses */
export const SUPPORTED_HARNESSES: PlutonHarness[] = [
  { id: 'github-copilot', name: 'GitHub Copilot' },
  { id: 'openai-codex', name: 'OpenAI Codex' },
  { id: 'opencode', name: 'Opencode' },
  { id: 'claude-code', name: 'Claude Code' },
];
/** .pluton -> metadata directory */
export const PLUTON = '.pluton';

/** ~/.pluton/config.json (global config) */
export const CONFIG_PATH = join(homedir(), PLUTON, 'config.json');

/** ~/.pluton/sessions/.. (pluton sessions) */
export const PLUTON_SESSION_PATH = join(homedir(), PLUTON, 'sessions');

/** ~/.pluton (base agent) */
export const PLUTON_HOME = join(homedir(), PLUTON);

/** ~/.pluton/pi (base pi adapter path) */
export const PI_HOME = join(PLUTON_HOME, 'pi');

/** ~/.pluton/github-copilot (base pi adapter path) */
export const COPILOT_HOME = join(PLUTON_HOME, 'copilot');
