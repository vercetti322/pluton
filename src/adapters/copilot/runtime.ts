import {
  CreateCopilotSessionOptions,
  PlutonCopilotClient,
  PlutonCopilotFusionTierId,
  PlutonCopilotModelCatalog,
  PlutonCopilotSdkSession,
  PlutonCopilotSessionRuntime,
  ResumeCopilotSessionOptions,
  PlutonCopilotThinkingLevel,
} from './types';
import { COPILOT_HOME } from '../../core/constants';
import { RuntimeConnection, CopilotClient } from '@microsoft/copilot-sdk';
import { PlutonCopilotSessionAdapter } from './adapter';
import { getAuthenticatedAccountId } from './auth';

/** Copilot Client singleton */
let copilotClient: PlutonCopilotClient | undefined;
let copilotClientPromise: Promise<PlutonCopilotClient> | undefined;

/**
 * Lazly create/fetch a single copilot client to be shared
 * by all pluton copilot sessions.
 *
 * @returns singleton copilot client
 */
export async function fetchCopilotClient(): Promise<PlutonCopilotClient> {
  if (copilotClient) return copilotClient;

  copilotClientPromise ??= (async () => {
    const client: PlutonCopilotClient = new CopilotClient({
      mode: 'coding-agent',
      runtime: RuntimeConnection.forInProcess({
        baseDirectory: COPILOT_HOME,
      }),
    });

    await client.start();
    return client;
  })();

  try {
    copilotClient = await copilotClientPromise;
    return copilotClient;
  } finally {
    // we have made the client so promise no longer needed
    copilotClientPromise = undefined;
  }
}

/**
 * Dump the singleton copilot client during cleanup.
 */
export async function disposeCopilotRuntime(): Promise<void> {
  await Promise.resolve(copilotClientPromise);

  if (copilotClient) {
    await copilotClient.stop();
    copilotClient = undefined;
  }
}

/**
 * Delete a specific copilot session's data.
 *
 * @param sessionId unique ID for copilot session
 */
export async function deleteCopilotSessionData(
  sessionId: string,
): Promise<void> {
  const client = await fetchCopilotClient();
  await client.deleteSession(sessionId);
}

/**
 * Returns the enabled copilot models catalog with
 * proper metadata (thinking levels, fusion tiers)
 *
 * @returns list of models and fusion tiers
 */
export async function getCopilotModelCatalog(): Promise<PlutonCopilotModelCatalog> {
  const client = await fetchCopilotClient();
  const catalog = await client.rpc.models.list({});

  return {
    models: catalog.models,
    fusionTiers:
      catalog.auto?.tiers
        .filter(
          (tier) => tier.status.enabled && tier.status.pickerVisible !== false,
        )
        .map((tier) => ({
          id: tier.fusionTier ?? tier.id,
          label: tier.displayName,
          description: tier.description,
          enabled: tier.status.enabled,
        })) ?? [],
  };
}

/**
 * Resume an existing copilot session.
 *
 * @param options custom params for copilot session
 * @returns copilot session runtime
 */
export async function resumeCopilotSessionRuntime(
  options: ResumeCopilotSessionOptions,
): Promise<PlutonCopilotSessionRuntime> {
  const client = await fetchCopilotClient();
  const modelId = options.modelId ?? 'fusion';

  const fusionTier = options.fusionTier ?? 'standard';
  const cwd = options.cwd ?? process.cwd();

  let sdkSession: Awaited<ReturnType<typeof client.resumeSession>>;
  try {
    sdkSession = await client.resumeSession(options.sessionId, {
      model: modelId,
      ...(modelId === 'fusion'
        ? {
            github: {
              capi: {
                fusionTier,
              },
            },
          }
        : {}),
      workingDirectory: cwd,
      events: {
        streaming: true,
        onEvent: options.onEvent,
      },
      permissions: {
        mode: 'allow-all',
      },
    });
  } catch (error) {
    throw error;
  }

  try {
    let accountLogin: string | undefined;

    if (options.accountLogin) {
      const activeAccount = await sdkSession.rpc.account.getActive();

      if (activeAccount?.login !== options.accountLogin) {
        // setActive expects the stable accountId from account.list(), not
        // the credential-specific selectionId returned by getAllUsers().
        const accounts = await client.rpc.account.list();
        const account = accounts.find(
          (candidate) => candidate.login === options.accountLogin,
        );

        // A previously selected account may have been removed or may no
        // longer have usable credentials. In that case, keep the account
        // the SDK resolved automatically rather than failing session resume.
        if (
          account &&
          account.health !== 'unavailable' &&
          account.health !== 'error'
        ) {
          try {
            await sdkSession.rpc.account.setActive({
              accountId: account.accountId,
            });
          } catch {
            // Account restoration is best-effort; preserve the resumed chat.
          }
        }
      }

      accountLogin = (await sdkSession.rpc.account.getActive())?.login;
    }

    return {
      ...createSessionRuntime(
        sdkSession,
        modelId,
        fusionTier,
        options.thinkingLevel,
      ),
      accountLogin,
    };
  } catch (error) {
    await sdkSession.disconnect();
    throw error;
  }
}
/**
 * Create a new copilot session.
 *
 * @param options custom params for copilot session
 * @returns copilot session runtime
 */
export async function createCopilotSessionRuntime(
  options: CreateCopilotSessionOptions,
): Promise<PlutonCopilotSessionRuntime> {
  const client = await fetchCopilotClient();

  const model = options.modelId ?? 'fusion';
  const fusionTier = options.fusionTier ?? 'standard';

  // 1. Create the session without a model.
  // This avoids model resolution before the account is attached.
  const sdkSession = await client.createSession({
    workingDirectory: options.cwd,
    events: {
      streaming: true,
      onEvent: options.onEvent,
    },
    permissions: {
      mode: 'allow-all',
    },
  });

  try {
    const accountId = getAuthenticatedAccountId();
    let accountLogin: string | undefined;

    if (accountId) {
      await sdkSession.rpc.account.setActive({ accountId });

      const activeAccount = await sdkSession.rpc.account.getActive();
      accountLogin = activeAccount?.login;

      if (activeAccount?.accountId !== accountId) {
        throw new Error(
          `Failed to activate GitHub Copilot account: ${accountId}`,
        );
      }
    }

    await sdkSession.setModel(model, model === 'fusion' ? { fusionTier } : {});
    return {
      ...createSessionRuntime(sdkSession, model, fusionTier),
      accountLogin,
    };
  } catch (error) {
    await sdkSession.disconnect();
    throw error;
  }
}

function createSessionRuntime(
  sdkSession: PlutonCopilotSdkSession,
  model: string,
  fusionTier: PlutonCopilotFusionTierId,
  thinkingLevel?: PlutonCopilotThinkingLevel,
): PlutonCopilotSessionRuntime {
  const adapter = new PlutonCopilotSessionAdapter(
    sdkSession,
    model,
    fusionTier,
    thinkingLevel,
  );

  return {
    sessionId: sdkSession.sessionId,
    session: adapter,
  };
}
