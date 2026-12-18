/** screen type constants */
export const PlutonScreens = {
  start: 'start',
  chat: 'chat',
  chooseProvider: 'chooseProvider',
} as const;

/** type of screen */
export type PlutonScreen = (typeof PlutonScreens)[keyof typeof PlutonScreens];

/** each screen receives a 'navigate' */
export type PlutonScreenProps = Readonly<{
  navigate: (screen: PlutonScreen) => void;
}>;

/** type for provider config */
export type ProviderId = 'openai' | 'copilot' | 'anthropic' | 'ollama' | 'xai';
export type AuthMethod = 'apiKey' | 'oauth' | 'none';

export type ProviderSettings = {
  model?: string;
  contextLength?: number;
  maxOutputTokens?: number;
  temperature?: number;
  baseUrl?: string;
  auth?: AuthMethod;
};

export type PlutonConfig = {
  version: 1;
  activeProvider?: ProviderId;
  providers: Partial<Record<ProviderId, ProviderSettings>>;
};
