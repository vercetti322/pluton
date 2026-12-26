import {
  createCopilotSessionRuntime,
  deleteCopilotSessionData,
  disposeCopilotRuntime,
  getCopilotModelCatalog,
  resumeCopilotSessionRuntime,
} from './runtime';
import type {
  PlutonCopilotModelCatalog,
  PlutonCopilotFusionTierId,
} from './types';

/**
 * Wrapper SDK Api for getting copilot models
 *
 * @returns list of copilot models
 */
export async function getAvailableCopilotModels(): Promise<PlutonCopilotModelCatalog> {
  return getCopilotModelCatalog();
}

export async function createCopilotRuntime(
  cwd: string,
  modelId?: string,
  fusionTier?: PlutonCopilotFusionTierId,
  toolNames?: readonly string[],
) {
  return createCopilotSessionRuntime(cwd, modelId, fusionTier, toolNames);
}

export async function disposeCopilotClient() {
  await disposeCopilotRuntime();
}

export async function deleteCopilotSession(sessionId: string): Promise<void> {
  await deleteCopilotSessionData(sessionId);
}

export async function resumeCopilotRuntime(
  cwd: string,
  sessionId: string,
  modelId?: string,
  fusionTier?: PlutonCopilotFusionTierId,
  toolNames?: readonly string[],
) {
  return resumeCopilotSessionRuntime(
    cwd,
    sessionId,
    modelId,
    fusionTier,
    toolNames,
  );
}
