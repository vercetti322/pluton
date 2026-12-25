import {
  AgentSessionRuntime,
  createAgentSessionFromServices,
  createAgentSessionServices,
  ModelRuntime,
  type CreateAgentSessionRuntimeFactory,
} from '@earendil-works/pi-coding-agent';
import { PLUTON_AUTH_PATH, PLUTON_MODELS_PATH, PLUTON_PATH } from './constants';
import { buildPromptContext, initResources } from '../../core/prompt/resources';
import { buildSystemPrompt } from '../../core/prompt/builder';
import { createPromptExtension } from '../../core/prompt/extension';

const agentRuntimeMap = new Map<string, AgentSessionRuntime>();

// singleton model runtime injected in all pi sessions
let modelRuntime: ModelRuntime | undefined;

/**
 * Register a new pi agent runtime in in-memory map
 *
 * @param sessionId unique UUID for pluton session
 * @param runtime pi agent runtime
 */
export function registerAgentRuntime(
  sessionId: string,
  runtime: AgentSessionRuntime,
): void {
  agentRuntimeMap.set(sessionId, runtime);
}

/**
 * Retrieve pi agent runtime from in-memory map
 *
 * @param sessionId unique UUID for pluton session
 * @returns pi agent runtime
 */
export function fetchAgentRuntime(sessionId: string): AgentSessionRuntime {
  const runtime = agentRuntimeMap.get(sessionId);
  if (!runtime) {
    throw new Error(`Runtime not found for Pluton session: ${sessionId}`);
  }

  return runtime;
}

/**
 * Remove pi agent runtie from in-memory map
 *
 * @param sessionId unique UUID for pluton session
 */
export async function removeAgentRuntime(sessionId: string): Promise<void> {
  const runtime = agentRuntimeMap.get(sessionId);
  // idempotent so a non-existent runtime is handled
  await runtime?.dispose();
  agentRuntimeMap.delete(sessionId);
}

/**
 * Replace pi agent runtime with the new one in pluton session
 *
 * @param sessionId unique UUID for pluton session
 * @param newRuntime new pi agent runtime
 */
export async function replaceAgentRuntime(
  sessionId: string,
  newRuntime: AgentSessionRuntime,
) {
  const runtime = agentRuntimeMap.get(sessionId);
  await runtime?.dispose();
  agentRuntimeMap.set(sessionId, newRuntime);
}

/**
 * Defines factory for agent runtime to be used when making/restoring
 * pi session with cwd bound services later, also injects the custom
 * system prompt instead of pi's default
 *
 * @param cwd current working dir
 * @param sessionManager session manager
 * @param sessionStartEvent default in pi API
 * @returns
 */
export async function runtimeFactory({
  cwd,
  sessionManager,
  sessionStartEvent,
}: Parameters<CreateAgentSessionRuntimeFactory>[0]) {
  const resources = await initResources(cwd);
  const context = buildPromptContext(cwd, resources);

  const systemPrompt = buildSystemPrompt(context);
  const services = await createAgentSessionServices({
    cwd,
    agentDir: PLUTON_PATH,
    modelRuntime: fetchModelRuntime(),
    resourceLoaderOptions: {
      extensionFactories: [createPromptExtension(systemPrompt)],
    },
  });

  return {
    ...(await createAgentSessionFromServices({
      services,
      sessionManager,
      sessionStartEvent,
    })),
    services,
    diagnostics: services.diagnostics,
  };
}

/**
 * Initialize singleton model runtime which is injected in every pi
 * agent runtimes
 *
 * @returns model runtime object
 */
export async function initModelRuntime(): Promise<ModelRuntime> {
  modelRuntime ??= await ModelRuntime.create({
    authPath: PLUTON_AUTH_PATH,
    modelsPath: PLUTON_MODELS_PATH,
  });

  return modelRuntime;
}

/**
 * Retrieve the singleton model runtime
 *
 * @returns model runtime object
 */
export function fetchModelRuntime(): ModelRuntime {
  if (!modelRuntime) {
    throw new Error('ModelRuntime has not been initialized');
  }
  return modelRuntime;
}
