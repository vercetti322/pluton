import { PlutonSettings, PlutonSettingsUpdateOptions } from './types';
import { fetchAgentRuntime } from '../runtime/api';

/**
 * Get resolved settings for current pluton session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @returns resolved settings from settings manager
 */
export function getSettings(plutonSessionId: string): PlutonSettings {
  const runtime = fetchAgentRuntime(plutonSessionId);
  return runtime.services.settingsManager.getSettings();
}

/**
 * Get global settings for current pluton session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @returns global settings from settings manager
 */
export function getGlobalSettings(plutonSessionId: string): PlutonSettings {
  const runtime = fetchAgentRuntime(plutonSessionId);
  return runtime.services.settingsManager.getGlobalSettings();
}

/**
 * Get project settings for current pluton session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @returns project settings from settings manager
 */
export function getProjectSettings(plutonSessionId: string): PlutonSettings {
  const runtime = fetchAgentRuntime(plutonSessionId);
  return runtime.services.settingsManager.getProjectSettings();
}

/**
 * Apply pluton settings overrides
 *
 * @param plutonSessionId unique UUID for pluton session
 * @param updates options supplied for overriding settings
 */
export async function updateSettings(
  plutonSessionId: string,
  updates: PlutonSettingsUpdateOptions,
): Promise<void> {
  const settingsManager =
    fetchAgentRuntime(plutonSessionId).services.settingsManager;

  if (updates.defaultModel !== undefined) {
    const provider =
      updates.defaultProvider ?? settingsManager.getDefaultProvider();

    if (!provider) {
      throw new Error('A provider is required to set the default model');
    }

    settingsManager.setDefaultModelAndProvider(provider, updates.defaultModel);
  } else if (updates.defaultProvider !== undefined) {
    const model = settingsManager.getDefaultModel();

    if (!model) {
      throw new Error('A model is required along with the default provider');
    }

    settingsManager.setDefaultModelAndProvider(updates.defaultProvider, model);
  }

  if (updates.defaultThinkingLevel !== undefined) {
    settingsManager.setDefaultThinkingLevel(updates.defaultThinkingLevel);
  }

  if (updates.steeringMode !== undefined) {
    settingsManager.setSteeringMode(updates.steeringMode);
  }

  if (updates.followUpMode !== undefined) {
    settingsManager.setFollowUpMode(updates.followUpMode);
  }

  if (updates.skillPaths !== undefined) {
    settingsManager.setSkillPaths(updates.skillPaths);
  }

  if (updates.extensionPaths !== undefined) {
    settingsManager.setExtensionPaths(updates.extensionPaths);
  }

  if (updates.promptTemplatePaths !== undefined) {
    settingsManager.setPromptTemplatePaths(updates.promptTemplatePaths);
  }

  await settingsManager.flush();
}
