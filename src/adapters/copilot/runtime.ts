import {
  CreateCopilotSessionOptions,
  PlutonCopilotClient,
  PlutonCopilotConfig,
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

let copilotClient: PlutonCopilotClient | undefined;
let copilotClientPromise: Promise<PlutonCopilotClient> | undefined;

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
    // we have made the client so not needed
    copilotClientPromise = undefined;
  }
}

export async function disposeCopilotRuntime(): Promise<void> {
  await Promise.resolve(copilotClientPromise);

  if (copilotClient) {
    await copilotClient.stop();
    copilotClient = undefined;
  }
}

export async function deleteCopilotSessionData(
  sessionId: string,
): Promise<void> {
  const client = await fetchCopilotClient();
  await client.deleteSession(sessionId);
}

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

function resolveSessionOptions(
  options: CreateCopilotSessionOptions,
  config: PlutonCopilotConfig,
) {
  return {
    modelId: options.modelId ?? config.defaultModel,
    fusionTier: options.fusionTier ?? config.defaultFusionTier,
    cwd: options.cwd,
    systemMessage: config.systemMessage,
  };
}

export async function resumeCopilotSessionRuntime(
  options: ResumeCopilotSessionOptions,
  config: PlutonCopilotConfig,
): Promise<PlutonCopilotSessionRuntime> {
  const client = await fetchCopilotClient();
  const resolved = resolveSessionOptions(options, config);

  // uses custom system prompt
  const sdkSession = await client.resumeSession(options.sessionId, {
    model: resolved.modelId,
    ...(resolved.modelId === 'fusion'
      ? { fusionTier: resolved.fusionTier }
      : {}),
    workingDirectory: resolved.cwd,
    systemMessage: {
      mode: 'replace',
      content: resolved.systemMessage,
    },
  });

  return createSessionRuntime(
    sdkSession,
    resolved.cwd,
    resolved.modelId,
    resolved.fusionTier,
    [],
  );
}

export async function createCopilotSessionRuntime(
  options: CreateCopilotSessionOptions,
  config: PlutonCopilotConfig,
): Promise<PlutonCopilotSessionRuntime> {
  const client = await fetchCopilotClient();
  const resolved = resolveSessionOptions(options, config);

  // uses custom system prompt
  const sdkSession = await client.createSession({
    name: 'Pluton session',
    model: resolved.modelId,
    ...(resolved.modelId === 'fusion'
      ? { fusionTier: resolved.fusionTier }
      : {}),
    workingDirectory: resolved.cwd,
    systemMessage: {
      mode: 'replace',
      content: resolved.systemMessage,
    },
  });

  return createSessionRuntime(
    sdkSession,
    resolved.cwd,
    resolved.modelId,
    resolved.fusionTier,
    [],
  );
}

function createSessionRuntime(
  sdkSession: PlutonCopilotSdkSession,
  cwd: string,
  modelId: string,
  fusionTier: PlutonCopilotFusionTierId,
  toolNames: readonly string[],
  thinkingLevel?: PlutonCopilotThinkingLevel,
): PlutonCopilotSessionRuntime {
  const adapter = new PlutonCopilotSessionAdapter(
    sdkSession,
    modelId,
    fusionTier,
    thinkingLevel,
  );

  return {
    cwd,
    sessionId: sdkSession.sessionId,
    toolNames,
    session: adapter,
    dispose: () => adapter.dispose(),
  };
}
