import {
  CopilotClient,
  RuntimeConnection,
  type FusionTier,
  type SessionEvent,
} from '@microsoft/copilot-sdk';
import { join } from 'node:path';
import { getOAuthRefreshToken } from '../auth/api';
import { PLUTON_PATH } from '../runtime/constants';
import { buildPromptContext, initResources } from '../../core/prompt/resources';
import { buildSystemPrompt } from '../../core/prompt/builder';
import type {
  PlutonCopilotSdkSession,
  PlutonCopilotModelCatalog,
  PlutonCopilotSessionRuntime,
} from './types';
import { createCopilotTools } from './tools';

let copilotClient: CopilotClient | undefined;
let copilotClientPromise: Promise<CopilotClient> | undefined;

async function fetchCopilotClient(): Promise<CopilotClient> {
  if (copilotClient) return copilotClient;

  copilotClientPromise ??= (async () => {
    const refreshToken = await getOAuthRefreshToken('github-copilot');
    const client = new CopilotClient({
      mode: 'coding-agent',
      runtime: RuntimeConnection.forInProcess({
        baseDirectory: join(PLUTON_PATH, 'copilot'),
      }),
      github: {
        token: refreshToken,
        useLoggedInUser: false,
      },
    });

    await client.start();
    return client;
  })();

  try {
    copilotClient = await copilotClientPromise;
    return copilotClient;
  } finally {
    copilotClientPromise = undefined;
  }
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

export async function disposeCopilotRuntime(): Promise<void> {
  if (copilotClientPromise) {
    await copilotClientPromise;
  }
  await copilotClient?.stop();
  copilotClient = undefined;
}

export async function deleteCopilotSessionData(
  sessionId: string,
): Promise<void> {
  const client = await fetchCopilotClient();
  await client.deleteSession(sessionId);
}

class CopilotSessionAdapter {
  private readonly events: SessionEvent[] = [];
  private currentModel: {
    provider: 'github-copilot';
    id: string;
    fusionTier?: string;
  };

  constructor(
    private readonly sdkSession: PlutonCopilotSdkSession,
    modelId: string,
    fusionTier?: string,
  ) {
    this.currentModel = {
      provider: 'github-copilot',
      id: modelId,
      ...(fusionTier ? { fusionTier } : {}),
    };

    sdkSession.on((event) => {
      this.events.push(event);
    });
  }

  async prompt(text: string): Promise<void> {
    await this.sdkSession.sendAndWait({ prompt: text });
    const events = await this.sdkSession.getEvents();
    this.events.splice(0, this.events.length, ...events);
  }

  async abort(): Promise<void> {
    await this.sdkSession.abort();
  }

  async waitForIdle(): Promise<void> {}

  getMessages(): SessionEvent[] {
    return [...this.events];
  }

  subscribe(listener: (event: SessionEvent) => void): () => void {
    return this.sdkSession.on(listener);
  }

  async setModel(
    modelId: string,
    fusionTier: FusionTier = 'standard',
  ): Promise<void> {
    if (modelId === 'fusion') {
      await this.sdkSession.setModel('fusion', {
        fusionTier,
      });
      this.currentModel = {
        provider: 'github-copilot',
        id: 'fusion',
        fusionTier,
      };
      return;
    }

    await this.sdkSession.setModel(modelId);
    this.currentModel = {
      provider: 'github-copilot',
      id: modelId,
    };
  }

  getCurrentModel() {
    return this.currentModel;
  }

  async compact(): Promise<never> {
    throw new Error('Compaction is not supported for Copilot SDK sessions');
  }

  getAllTools(): [] {
    return [];
  }

  async dispose(): Promise<void> {
    await this.sdkSession.disconnect();
  }
}

async function buildCopilotSystemPrompt(cwd: string): Promise<string> {
  const resources = await initResources(cwd);
  const context = buildPromptContext(cwd, resources);
  return buildSystemPrompt(context);
}

export async function createCopilotSessionRuntime(
  cwd: string,
  modelId = 'fusion',
  fusionTier: FusionTier = 'standard',
  toolNames: readonly string[] = [],
): Promise<PlutonCopilotSessionRuntime> {
  const client = await fetchCopilotClient();
  const systemPrompt = await buildCopilotSystemPrompt(cwd);
  const tools = createCopilotTools(cwd, toolNames);
  const sdkSession = await client.createSession({
    name: 'Pluton session',
    model: modelId,
    ...(modelId === 'fusion' ? { fusionTier } : {}),
    workingDirectory: cwd,
    tools: {
      availableTools: toolNames,
      definitions: tools,
    },
    systemMessage: {
      mode: 'replace',
      content: systemPrompt,
    },
  });

  const session = new CopilotSessionAdapter(
    sdkSession,
    modelId,
    modelId === 'fusion' ? fusionTier : undefined,
  );

  return {
    kind: 'copilot',
    cwd,
    sessionId: sdkSession.sessionId,
    toolNames,
    session,
    dispose: () => session.dispose(),
  };
}

export async function resumeCopilotSessionRuntime(
  cwd: string,
  sessionId: string,
  modelId = 'fusion',
  fusionTier: FusionTier = 'standard',
  toolNames: readonly string[] = [],
): Promise<PlutonCopilotSessionRuntime> {
  const client = await fetchCopilotClient();
  const systemPrompt = await buildCopilotSystemPrompt(cwd);
  const tools = createCopilotTools(cwd, toolNames);
  const sdkSession = await client.resumeSession(sessionId, {
    model: modelId,
    ...(modelId === 'fusion' ? { fusionTier } : {}),
    workingDirectory: cwd,
    tools: {
      availableTools: toolNames,
      definitions: tools,
    },
    systemMessage: {
      mode: 'replace',
      content: systemPrompt,
    },
  });

  const session = new CopilotSessionAdapter(
    sdkSession,
    modelId,
    modelId === 'fusion' ? fusionTier : undefined,
  );

  return {
    kind: 'copilot',
    cwd,
    sessionId: sdkSession.sessionId,
    toolNames,
    session,
    dispose: () => session.dispose(),
  };
}
