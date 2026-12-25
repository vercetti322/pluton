import { ExtensionFactory } from '@earendil-works/pi-coding-agent';

/**
 * Return 'before_agent_start' hook callback with custom
 * system prompt
 *
 * @param systemPrompt custom pluton system prompt
 * @returns pi's extension callback
 */
export function createPromptExtension(systemPrompt: string): ExtensionFactory {
  return (pi) => {
    pi.on('before_agent_start', () => ({ systemPrompt }));
  };
}
