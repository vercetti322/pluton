import { homedir } from 'node:os';
import { join } from 'node:path';

/** .pluton -> metadata directory */
export const PLUTON = '.pluton';

/** ~/.pluton/config.json (global config) */
export const CONFIG_PATH = join(homedir(), PLUTON, 'config.json');

/** ~/.pluton/sessions/.. (pluton sessions) */
export const PLUTON_SESSION_PATH = join(homedir(), PLUTON, 'sessions');

/** ~/.pluton/pi/sessions/.. (pi sessions) */
export const PI_SESSION_PATH = join(PLUTON_SESSION_PATH, 'pi');

/** ~/.pluton (base agent) */
export const PLUTON_PATH = join(homedir(), PLUTON);

/** ~/.pluton/auth.json (store model credentials) */
export const PLUTON_AUTH_PATH = join(PLUTON_PATH, 'auth.json');

/** ~/.pluton/models.json (store model credentials) */
export const PLUTON_MODELS_PATH = join(PLUTON_PATH, 'models.json');
