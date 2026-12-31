import {
  PlutonCopilotChatMessage,
  PlutonCopilotFusionTierId,
  PlutonCopilotModelCatalog,
  PlutonCopilotSessionEvent,
  PlutonCopilotSessionRuntime,
  PlutonCopilotThinkingLevel,
} from '../adapters/copilot/types';
import { PlutonSession, PlutonHarnessId } from '../core/types';
import { getAllAuthStatuses, getActiveSession, getSession, createSession, setActiveSession } from '../core/api';
import { createCopilotSessionRuntime, getCopilotModelCatalog, resumeCopilotSessionRuntime } from '../adapters/copilot/runtime';
import { SUPPORTED_HARNESSES } from '../core/constants';

export interface CopilotStartup {
  authStatuses: Partial<Record<PlutonHarnessId, boolean>>;
  runtime?: PlutonCopilotSessionRuntime;
  plutonSession?: PlutonSession;
  currentModel?: ReturnType<PlutonCopilotSessionRuntime['session']['getCurrentModel']>;
  messages: PlutonCopilotChatMessage[];
  catalog: PlutonCopilotModelCatalog;
  error?: string;
}

export interface CopilotReadyStartup extends CopilotStartup {
  runtime: PlutonCopilotSessionRuntime;
  plutonSession: PlutonSession;
  currentModel: ReturnType<PlutonCopilotSessionRuntime['session']['getCurrentModel']>;
}

let eventHandler: ((event: PlutonCopilotSessionEvent) => void) | undefined;
const queuedEvents: PlutonCopilotSessionEvent[] = [];

export function emitStartupEvent(event: PlutonCopilotSessionEvent) {
  if (eventHandler) eventHandler(event);
  else queuedEvents.push(event);
}

export function subscribeStartupEvents(handler: (event: PlutonCopilotSessionEvent) => void) {
  eventHandler = handler;
  for (const event of queuedEvents.splice(0)) handler(event);
  return () => {
    if (eventHandler === handler) eventHandler = undefined;
  };
}

export async function initializeStartup(
  options: { newSession?: boolean; sessionId?: string } = {},
): Promise<CopilotStartup> {
  const authStatuses = await getAllAuthStatuses();
  const startup: CopilotStartup = {
    authStatuses,
    messages: [],
    catalog: { models: [], fusionTiers: [] },
  };

  if (!authStatuses['github-copilot']) return startup;

  let runtime: PlutonCopilotSessionRuntime | undefined;
  try {
    const cwd = process.cwd();
    const activeSession = options.sessionId
      ? await getSession(options.sessionId)
      : options.newSession
        ? null
        : await getActiveSession();

    if (options.sessionId && !activeSession) {
      throw new Error(`Pluton session not found: ${options.sessionId}`);
    }

    if (
      options.sessionId &&
      activeSession?.harness.id !== 'github-copilot'
    ) {
      throw new Error('Only GitHub Copilot Pluton sessions can be resumed.');
    }

    const sessionId = activeSession?.harnessSessionId;
    if (options.sessionId && !sessionId) {
      throw new Error('The selected Pluton session has no Copilot session ID.');
    }

    if (
      activeSession?.harness.id === 'github-copilot' &&
      sessionId &&
      (options.sessionId !== undefined || activeSession.cwd === cwd)
    ) {
      const metadata = activeSession.harnessMetadata?.copilot;
      runtime = await resumeCopilotSessionRuntime({
        sessionId,
        cwd: options.sessionId ? activeSession.cwd : cwd,
        modelId: metadata?.selectedModelId,
        fusionTier: metadata?.fusionTier as PlutonCopilotFusionTierId | undefined,
        thinkingLevel: metadata?.thinkingLevel as PlutonCopilotThinkingLevel | undefined,
        accountLogin: metadata?.activeLogin,
        onEvent: emitStartupEvent,
      });
      await setActiveSession(activeSession.id);
      startup.plutonSession = activeSession;
    } else {
      runtime = await createCopilotSessionRuntime({ cwd, onEvent: emitStartupEvent });
      const model = runtime.session.getCurrentModel();
      startup.plutonSession = await createSession({
        cwd,
        harness: SUPPORTED_HARNESSES.find((harness) => harness.id === 'github-copilot')!,
        harnessSessionId: runtime.sessionId,
        harnessMetadata: {
          copilot: {
            selectedModelId: model.id,
            fusionTier: model.fusionTier,
            thinkingLevel: runtime.session.getThinkingLevel(),
            activeLogin: runtime.accountLogin,
          },
        },
      });
    }

    startup.runtime = runtime;
    startup.currentModel = runtime.session.getCurrentModel();
    startup.messages = (await runtime.session.getMessages()).map(
      (message): PlutonCopilotChatMessage => ({ ...message, status: 'completed' }),
    );
    startup.catalog = await getCopilotModelCatalog();
    return startup;
  } catch (error) {
    if (runtime) await runtime.session.dispose();
    throw error;
  }
}
