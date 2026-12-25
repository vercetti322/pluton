import { PlutonProviderId } from '../auth/types';
import { fetchAgentRuntime, fetchModelRuntime } from '../runtime/api';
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
  const runtime = fetchAgentRuntime(plutonSessionId);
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
  const runtime = fetchAgentRuntime(plutonSessionId);
  await runtime.session.abort();
}

/**
 * Wait for the agent session to complete
 *
 * @param plutonSessionId unique UUID for pluton session
 */
export async function waitForIdle(plutonSessionId: string): Promise<void> {
  const runtime = fetchAgentRuntime(plutonSessionId);
  await runtime.session.waitForIdle();
}

/**
 * Retrieve list of messages in pluton session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @returns list of messages
 */
export function getMessages(plutonSessionId: string): PlutonMessage[] {
  const runtime = fetchAgentRuntime(plutonSessionId);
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
  const runtime = fetchAgentRuntime(plutonSessionId);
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
  const modelRuntime = fetchModelRuntime();
  const model = modelRuntime.getModel(providerId, modelId);

  if (!model) {
    throw new Error(`Model not found: ${providerId}/${modelId}`);
  }

  const agentRuntime = fetchAgentRuntime(plutonSessionId);
  // deliberately did not set mutation options
  await agentRuntime.session.setModel(model);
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
  const agentSession = fetchAgentRuntime(plutonSessionId).session;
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
  const runtime = fetchAgentRuntime(plutonSessionId);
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
  const runtime = fetchAgentRuntime(plutonSessionId);
  return runtime.session.subscribe(listener);
}

/**
 * Fetch prompts from a pluton session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @returns prompts with diagnostics on error (if any)
 */
export function getPromptTemplates(plutonSessionId: string) {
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
  const runtime = fetchAgentRuntime(plutonSessionId);
  const { prompts } = runtime.services.resourceLoader.getPrompts();
  return prompts.find((prompt) => prompt.name === name);
}
