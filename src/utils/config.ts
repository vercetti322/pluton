import { EMPTY_CONFIG, CONFIG_DIR } from './constants';
import { PlutonConfig } from './types';
import { readFile } from 'node:fs/promises';

export async function providerConfigured(): Promise<boolean> {
  const config = await loadConfig();
  return config.activeProvider !== undefined;
}

async function loadConfig(): Promise<PlutonConfig> {
  let raw: string;
  try {
    raw = await readFile(CONFIG_DIR, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return { ...EMPTY_CONFIG, providers: {} };
    }
    throw err;
  }

  try {
    const saved = JSON.parse(raw) as Partial<PlutonConfig>;
    return { ...EMPTY_CONFIG, ...saved, providers: { ...saved.providers } };
  } catch {
    throw new Error(`Config file is not valid JSON: ${CONFIG_DIR}`);
  }
}
