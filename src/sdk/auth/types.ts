import {
  Model,
  Api,
  AuthInteraction,
  AuthEvent,
  AuthOperationOptions,
  AuthPrompt,
  AuthType,
  Credential,
  LoginOptions,
  Provider,
} from '@earendil-works/pi-ai';
import { ALLOWED_PROVIDERS } from './constants';
import { ModelRuntime } from '@earendil-works/pi-coding-agent';

/** pi's auth types (api_key or oauth) alias */
export type PlutonAuthType = AuthType;

/** pi's auth interaction alias */
export type PlutonAuthInteraction = AuthInteraction;

/** pi's auth prompt alias */
export type PlutonAuthPrompt = AuthPrompt;

/** pi's auth event alias */
export type PlutonAuthEvent = AuthEvent;

/** pi's device-code event alias (github-copilot for now) */
export type PlutonDeviceCodeEvent = Extract<
  PlutonAuthEvent,
  { type: 'device_code' }
>;

/** callbacks used by a UI to handle auth prompts and events */
export type PlutonAuthCallbacks = {
  prompt: (prompt: PlutonAuthPrompt) => Promise<string>;
  notify: (event: PlutonAuthEvent) => void;
};

/** login options plus the signal used to cancel the auth operation */
export type PlutonAuthLoginOptions = PlutonLoginOptions & {
  signal?: AbortSignal;
};

/** pi's auth status alias */
export type PlutonAuthStatus = ReturnType<
  ModelRuntime['getProviderAuthStatus']
>;

/** pi's login options (device code, agent name) */
export type PlutonLoginOptions = LoginOptions;

/** pi's credential (api_key or oauth) */
export type PlutonCredential = Credential;

/** subset of pi's provider option type */
export type PlutonProviderId = (typeof ALLOWED_PROVIDERS)[number];

/** pi's provider with built-in API */
export type PlutonProvider = Provider<Api>;

/** pi's model with built-in API */
export type PlutonModel = Model<Api>;

/** pi's option to abort auth operation */
export type PlutonAuthOperationOptions = AuthOperationOptions;

/** pi's type for result of model refresh operation */
export type PlutonModelRefreshResult = Awaited<
  ReturnType<ModelRuntime['refresh']>
>;
