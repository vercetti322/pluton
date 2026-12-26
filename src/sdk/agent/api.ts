import { PlutonProviderId } from '../auth/types';
import type { AgentSession } from '@earendil-works/pi-coding-agent';
import {
  fetchAgentRuntime,
  fetchCopilotRuntime,
  fetchModelRuntime,
  fetchSessionRuntime,
  isCopilotRuntime,
  removeCopilotRuntime,
  replaceCopilotRuntime,
} from '../runtime/api';
import { createCopilotRuntime } from '../copilot/api';
import { updateConversationRuntime } from '../session/api';
import type { PlutonCopilotSessionEvent } from '../copilot/types';
import type { PlutonCopilotFusionTierId } from '../copilot/types';
import { PlutonThinkingLevel } from '../settings/types';
import {
  PlutonCompactionResult,
  PlutonCurrentModel,
  PlutonEventListener,
  PlutonMessage,
  PlutonPromptOptions,
  PlutonToolInfo,
} from './types';

/**
 * Prompt the LLM for a response
 *
 * @param plutonSessionId unique UUID for pluton session
 * @param text content of the prompt
 * @param options optional params for tuning
 */
export async function prompt(
  plutonSessionId: string,
  text: string,
  options?: PlutonPromptOptions,
): Promise<void> {
  const runtime = fetchSessionRuntime(plutonSessionId);
  if (isCopilotRuntime(runtime)) {
    await runtime.session.prompt(text);
    return;
  }
  // the runtime forks whenever cwd changes in a
  // pluton session so the old conversation is included
  await runtime.session.prompt(text, options);
}

/**
 * Abort the agent session run
 *
 * @param plutonSessionId unique UUID for pluton session
 */
export async function abort(plutonSessionId: string): Promise<void> {
  const runtime = fetchSessionRuntime(plutonSessionId);
  if (isCopilotRuntime(runtime)) {
    await runtime.session.abort();
    return;
  }
  await runtime.session.abort();
}

/**
 * Wait for the agent session to complete
 *
 * @param plutonSessionId unique UUID for pluton session
 */
export async function waitForIdle(plutonSessionId: string): Promise<void> {
  const runtime = fetchSessionRuntime(plutonSessionId);
  if (isCopilotRuntime(runtime)) {
    await runtime.session.waitForIdle();
    return;
  }
  await runtime.session.waitForIdle();
}

/**
 * Retrieve list of messages in pluton session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @returns list of messages
 */
export function getMessages(plutonSessionId: string): PlutonMessage[] {
  const runtime = fetchSessionRuntime(plutonSessionId);
  if (isCopilotRuntime(runtime)) {
    return runtime.session.getMessages();
  }
  return runtime.session.messages;
}

/**
 * Run pi's compaction on the current pluton session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @param customInstructions optional instruction for compaction
 * @returns compaction result (statistics)
 */
export async function compact(
  plutonSessionId: string,
  customInstructions?: string,
): Promise<PlutonCompactionResult> {
  const runtime = fetchSessionRuntime(plutonSessionId);
  if (isCopilotRuntime(runtime)) {
    return runtime.session.compact();
  }
  return await runtime.session.compact(customInstructions);
}

/**
 * Set model in current pluton session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @param providerId id of the provider
 * @param modelId id of the model
 */
export async function setModel(
  plutonSessionId: string,
  providerId: PlutonProviderId,
  modelId: string,
): Promise<void> {
  if (providerId === 'github-copilot') {
    await setCopilotModel(plutonSessionId, modelId);
    return;
  }

  await removeCopilotRuntime(plutonSessionId);
  const modelRuntime = fetchModelRuntime();
  const model = modelRuntime.getModel(providerId, modelId);

  if (!model) {
    throw new Error(`Model not found: ${providerId}/${modelId}`);
  }

  const agentRuntime = fetchAgentRuntime(plutonSessionId);
  // deliberately did not set mutation options
  await agentRuntime.session.setModel(model);
  await updateConversationRuntime(plutonSessionId, {
    runtime: 'pi',
    provider: providerId,
    modelId,
  });
}

/**
 * Set a GitHub Copilot model or Fusion tier in a Pluton session
 */
export async function setCopilotModel(
  plutonSessionId: string,
  modelId: string,
  fusionTier?: PlutonCopilotFusionTierId,
): Promise<void> {
  const existingCopilotRuntime = fetchCopilotRuntime(plutonSessionId);
  if (existingCopilotRuntime) {
    await existingCopilotRuntime.session.setModel(modelId, fusionTier);
    await updateConversationRuntime(plutonSessionId, {
      runtime: 'copilot',
      copilotSessionId: existingCopilotRuntime.sessionId,
      provider: 'github-copilot',
      modelId,
      fusionTier,
      toolNames: existingCopilotRuntime.toolNames,
    });
    return;
  }

  const piRuntime = fetchAgentRuntime(plutonSessionId);
  const toolNames = piRuntime.session.getActiveToolNames();
  const copilotRuntime = await createCopilotRuntime(
    piRuntime.cwd,
    modelId,
    fusionTier,
    toolNames,
  );
  await replaceCopilotRuntime(plutonSessionId, copilotRuntime);
  await updateConversationRuntime(plutonSessionId, {
    runtime: 'copilot',
    copilotSessionId: copilotRuntime.sessionId,
    provider: 'github-copilot',
    modelId,
    fusionTier,
    toolNames,
  });
}

/**
 * Set thinking level in current pluton session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @param level pi's thinking levels
 */
export function setThinkingLevel(
  plutonSessionId: string,
  level: PlutonThinkingLevel,
): void {
  if (fetchCopilotRuntime(plutonSessionId)) {
    throw new Error(
      'Thinking levels are not supported by Copilot SDK sessions',
    );
  }
  const runtime = fetchAgentRuntime(plutonSessionId);
  runtime.session.setThinkingLevel(level);
}

/**
 * Get available thinking levels of session's model
 *
 * @param plutonSessionId unique UUID for pluton session
 * @returns list of thinking levels
 */
export function getAvailableThinkingLevels(
  plutonSessionId: string,
): PlutonThinkingLevel[] {
  if (fetchCopilotRuntime(plutonSessionId)) {
    return [];
  }
  const runtime = fetchAgentRuntime(plutonSessionId);
  return runtime.session.getAvailableThinkingLevels();
}

/**
 * If the model in current session supports thinking
 *
 * @param plutonSessionId unique UUID for pluton session
 * @returns true/false
 */
export function supportsThinking(plutonSessionId: string): boolean {
  if (fetchCopilotRuntime(plutonSessionId)) {
    return false;
  }
  const runtime = fetchAgentRuntime(plutonSessionId);
  return runtime.session.supportsThinking();
}

/**
 * Retrieve model selected in current pluton session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @returns model (if configured)
 */
export function getCurrentModel(
  plutonSessionId: string,
): PlutonCurrentModel | undefined {
  const runtime = fetchSessionRuntime(plutonSessionId);
  if (isCopilotRuntime(runtime)) {
    return runtime.session.getCurrentModel();
  }

  const agentSession = runtime.session;
  const model = agentSession.model;

  if (!model) return undefined;
  return {
    provider: model.provider,
    id: model.id,
    thinkingLevel: agentSession.thinkingLevel,
  };
}

/**
 * Retrieve list of tools configured for current session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @returns list of pi's tools
 */
export function getAllTools(plutonSessionId: string): PlutonToolInfo[] {
  const runtime = fetchSessionRuntime(plutonSessionId);
  if (isCopilotRuntime(runtime)) {
    return runtime.session.getAllTools();
  }
  return runtime.session.getAllTools();
}

/**
 * API for internal pi agent's event listener
 *
 * @param plutonSessionId unique UUID for pluton session
 * @param listener pi event listener
 * @returns callback for pi events
 */
export function subscribe(
  plutonSessionId: string,
  listener: PlutonEventListener,
): () => void {
  const runtime = fetchSessionRuntime(plutonSessionId);
  if (isCopilotRuntime(runtime)) {
    return runtime.session.subscribe(
      listener as (event: PlutonCopilotSessionEvent) => void,
    );
  }
  return runtime.session.subscribe(
    listener as Parameters<AgentSession['subscribe']>[0],
  );
}

/**
 * Fetch prompts from a pluton session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @returns prompts with diagnostics on error (if any)
 */
export function getPromptTemplates(plutonSessionId: string) {
  if (fetchCopilotRuntime(plutonSessionId)) {
    throw new Error(
      'Prompt templates are not supported by Copilot SDK sessions',
    );
  }
  const runtime = fetchAgentRuntime(plutonSessionId);
  return runtime.services.resourceLoader.getPrompts();
}

/**
 * Fetch list of skills from a pluton session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @returns skills with diagnostics on error (if any)
 */
export function getSkills(plutonSessionId: string) {
  if (fetchCopilotRuntime(plutonSessionId)) {
    throw new Error('Skills are not supported by Copilot SDK sessions');
  }
  const runtime = fetchAgentRuntime(plutonSessionId);
  return runtime.services.resourceLoader.getSkills();
}

/**
 * Retrieve a prompt template by name
 *
 * @param plutonSessionId unique UUID for pluton session
 * @param name prompt template name
 * @returns specific prompt (if found)
 */
export function getPromptTemplate(plutonSessionId: string, name: string) {
  if (fetchCopilotRuntime(plutonSessionId)) {
    throw new Error(
      'Prompt templates are not supported by Copilot SDK sessions',
    );
  }
  const runtime = fetchAgentRuntime(plutonSessionId);
  const { prompts } = runtime.services.resourceLoader.getPrompts();
  return prompts.find((prompt) => prompt.name === name);
}
