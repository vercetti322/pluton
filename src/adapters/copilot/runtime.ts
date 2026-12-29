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
import { appendFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { PLUTON_HOME } from '../../core/constants';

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

const COPILOT_RESUME_DIAGNOSTICS_PATH = join(
  PLUTON_HOME,
  'copilot-resume-diagnostics.log',
);

function sanitizeDiagnosticMessage(message: string): string {
  return message
    .replace(/Bearer\\s+[^\\s"'\x60]+/gi, 'Bearer [REDACTED]')
    .replace(/gh[pousr]_[A-Za-z0-9_]{20,}/g, '[REDACTED_GITHUB_TOKEN]')
    .replace(/github_pat_[A-Za-z0-9_]{20,}/g, '[REDACTED_GITHUB_TOKEN]')
    .slice(0, 500);
}

async function writeCopilotResumeDiagnostic(
  event: string,
  details: Record<string, unknown> = {},
): Promise<void> {
  try {
    await mkdir(PLUTON_HOME, { recursive: true });
    await appendFile(
      COPILOT_RESUME_DIAGNOSTICS_PATH,
      `${JSON.stringify({
        timestamp: new Date().toISOString(),
        event,
        ...details,
      })}\\n`,
      'utf8',
    );
  } catch {
    // Diagnostics must never change session resume behavior.
  }
}

function getDiagnosticError(error: unknown): {
  name: string;
  message: string;
} {
  const name =
    error instanceof Error
      ? error.name
      : typeof error === 'object' && error !== null && 'name' in error
        ? String(error.name)
        : 'UnknownError';
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String(error.message)
        : String(error);

  return {
    name: sanitizeDiagnosticMessage(name),
    message: sanitizeDiagnosticMessage(message),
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

  await writeCopilotResumeDiagnostic('resume.begin', {
    modelId,
    fusionTier,
    savedLoginConfigured: Boolean(options.accountLogin),
  });

  try {
    const accounts = await client.rpc.account.list();
    await writeCopilotResumeDiagnostic('resume.accounts', {
      accountCount: accounts.length,
      savedLoginMatchCount: options.accountLogin
        ? accounts.filter((account) => account.login === options.accountLogin).length
        : null,
      accounts: accounts.map((account) => ({
        kind: account.kind,
        health: account.health ?? null,
      })),
    });
  } catch (error) {
    await writeCopilotResumeDiagnostic('resume.account-list.failed', {
      error: getDiagnosticError(error),
    });
  }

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
    await writeCopilotResumeDiagnostic('resume.sdk-succeeded');
  } catch (error) {
    await writeCopilotResumeDiagnostic('resume.sdk-failed', {
      error: getDiagnosticError(error),
    });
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
