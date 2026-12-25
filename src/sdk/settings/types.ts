import { SettingsManager } from '@earendil-works/pi-coding-agent';

/** resolved pi/pluton settings type */
export type PlutonSettings = ReturnType<SettingsManager['getSettings']>;

export type PlutonThinkingLevel = Parameters<
  SettingsManager['setDefaultThinkingLevel']
>[0];

/** params of pluton settings */
export type PlutonSettingsUpdateOptions = {
  defaultModel?: string;
  defaultProvider?: string;
  defaultThinkingLevel?: PlutonThinkingLevel;
  steeringMode?: 'all' | 'one-at-a-time';
  followUpMode?: 'all' | 'one-at-a-time';
  skillPaths?: string[];
  extensionPaths?: string[];
  promptTemplatePaths?: string[];
};
