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
import type { PlutonCopilotSessionRuntime } from '../copilot/types';

const agentRuntimeMap = new Map<string, AgentSessionRuntime>();
const copilotRuntimeMap = new Map<string, PlutonCopilotSessionRuntime>();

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
 * Retrieve a Copilot SDK runtime if one is registered for a Pluton session
 */
export function fetchCopilotRuntime(
  sessionId: string,
): PlutonCopilotSessionRuntime | undefined {
  return copilotRuntimeMap.get(sessionId);
}

/**
 * Retrieve the active runtime for a Pluton session
 */
export function fetchSessionRuntime(
  sessionId: string,
): AgentSessionRuntime | PlutonCopilotSessionRuntime {
  return fetchCopilotRuntime(sessionId) ?? fetchAgentRuntime(sessionId);
}

/**
 * Identify a Copilot SDK session runtime
 */
export function isCopilotRuntime(
  runtime: AgentSessionRuntime | PlutonCopilotSessionRuntime,
): runtime is PlutonCopilotSessionRuntime {
  return 'kind' in runtime && runtime.kind === 'copilot';
}

/**
 * Register a Copilot SDK runtime for a Pluton session
 */
export function registerCopilotRuntime(
  sessionId: string,
  runtime: PlutonCopilotSessionRuntime,
): void {
  copilotRuntimeMap.set(sessionId, runtime);
}

/**
 * Replace a Copilot SDK runtime for a Pluton session
 */
export async function replaceCopilotRuntime(
  sessionId: string,
  runtime: PlutonCopilotSessionRuntime,
): Promise<void> {
  await copilotRuntimeMap.get(sessionId)?.dispose();
  copilotRuntimeMap.set(sessionId, runtime);
}

/**
 * Remove a Copilot SDK runtime from a Pluton session
 */
export async function removeCopilotRuntime(sessionId: string): Promise<void> {
  await copilotRuntimeMap.get(sessionId)?.dispose();
  copilotRuntimeMap.delete(sessionId);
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
  await removeCopilotRuntime(sessionId);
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
