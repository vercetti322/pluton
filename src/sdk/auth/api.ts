import { fetchModelRuntime } from '../runtime/api';
import { PLUTON_AUTH_PATH } from '../runtime/constants';
import { readFile } from 'node:fs/promises';
import { ALLOWED_PROVIDERS } from './constants';
import {
  PlutonAuthInteraction,
  PlutonAuthCallbacks,
  PlutonAuthLoginOptions,
  PlutonAuthOperationOptions,
  PlutonAuthType,
  PlutonCredential,
  PlutonLoginOptions,
  PlutonProviderId,
  PlutonModelRefreshResult,
  PlutonProvider,
  PlutonAuthStatus,
  PlutonModel,
} from './types';

/**
 * Login into an existing model provider (in allowed list)
 *
 * @param providerId id of the provider
 * @param type oauth or api_key
 * @param interaction login interaction callbacks
 * @param options optional params
 * @returns credential object (oauth or api_key)
 */
export async function login(
  providerId: PlutonProviderId,
  type: PlutonAuthType,
  interaction: PlutonAuthInteraction,
  options?: PlutonLoginOptions,
): Promise<PlutonCredential> {
  const modelRuntime = fetchModelRuntime();
  return modelRuntime.login(providerId, type, interaction, options);
}

/**
 * Retrieve a stored OAuth refresh token for a provider
 *
 * @param providerId id of the provider
 * @returns stored OAuth refresh token
 */
export async function getOAuthRefreshToken(
  providerId: PlutonProviderId,
): Promise<string> {
  let authFile: string;

  try {
    authFile = await readFile(PLUTON_AUTH_PATH, 'utf8');
  } catch (cause) {
    throw new Error(`Unable to read provider credentials: ${providerId}`, {
      cause,
    });
  }

  let auth: Record<string, unknown>;
  try {
    auth = JSON.parse(authFile) as Record<string, unknown>;
  } catch (cause) {
    throw new Error(`Invalid provider credentials: ${providerId}`, {
      cause,
    });
  }

  const credential = auth[providerId];
  if (
    !credential ||
    typeof credential !== 'object' ||
    !('type' in credential) ||
    credential.type !== 'oauth' ||
    !('refresh' in credential) ||
    typeof credential.refresh !== 'string'
  ) {
    throw new Error(`OAuth credential not found: ${providerId}`);
  }

  return credential.refresh;
}

/**
 * Login a provider with UI callbacks for prompts and auth events
 *
 * @param provider provider to authenticate
 * @param type oauth or api_key
 * @param callbacks UI callbacks for prompts and auth events
 * @param options login options and optional cancellation signal
 */
export async function loginProvider(
  provider: PlutonProvider,
  type: PlutonAuthType,
  callbacks: PlutonAuthCallbacks,
  options?: PlutonAuthLoginOptions,
): Promise<PlutonCredential> {
  if (!ALLOWED_PROVIDERS.includes(provider.id as PlutonProviderId)) {
    throw new Error(`Unsupported provider: ${provider.id}`);
  }

  const { signal, ...loginOptions } = options ?? {};
  const interaction: PlutonAuthInteraction = {
    signal,
    prompt: callbacks.prompt,
    notify: callbacks.notify,
  };

  return login(
    provider.id as PlutonProviderId,
    type,
    interaction,
    loginOptions,
  );
}

/**
 * Logout from a connected model provider
 *
 * @param providerId id of the provider
 * @param options optional signal to abort
 */
export async function logout(
  providerId: PlutonProviderId,
  options?: PlutonAuthOperationOptions,
): Promise<void> {
  const modelRuntime = fetchModelRuntime();
  await modelRuntime.logout(providerId, options);
}

/**
 * Refresh model list in the list of providers
 *
 * @param providers list of logged in providers
 * @returns result of model refresh (if any error or aborted)
 */
export async function refreshModels(
  providers?: PlutonProviderId[],
): Promise<PlutonModelRefreshResult> {
  const modelRuntime = fetchModelRuntime();
  return modelRuntime.refresh({ allowNetwork: true, providers });
}

/**
 * Fetch list of pi providers which are allowed
 *
 * @returns pi's provider object array
 */
export function getProviders(): PlutonProvider[] {
  const modelRuntime = fetchModelRuntime();

  return modelRuntime
    .getProviders()
    .filter((provider) =>
      ALLOWED_PROVIDERS.includes(provider.id as PlutonProviderId),
    );
}

/**
 * Fetch all available models from allowed providers
 *
 * @returns available models from allowed providers
 */
export async function getAvailableModels(): Promise<PlutonModel[]> {
  const modelRuntime = fetchModelRuntime();
  const models = await modelRuntime.getAllAvailable();

  return models.filter(
    (model): model is PlutonModel =>
      model.type === 'chat' &&
      ALLOWED_PROVIDERS.includes(model.provider as PlutonProviderId),
  );
}

/**
 * Retrieve the login status of a provider
 *
 * @param providerId id of the provider
 * @returns auth status of provider
 */
export function getAuthStatus(providerId: PlutonProviderId): PlutonAuthStatus {
  const modelRuntime = fetchModelRuntime();
  return modelRuntime.getProviderAuthStatus(providerId);
}
