import {
  createAgentSessionRuntime,
  SessionManager,
} from '@earendil-works/pi-coding-agent';
import {
  PlutonConversationSession,
  PlutonSession,
  CreatePlutonSessionOptions,
  ListPlutonSessionsResult,
  CreatePlutonConversationOptions,
} from './types';
import {
  savePlutonSession,
  loadPlutonSession,
  loadPlutonSessions,
  removePlutonSession,
} from './utils';
import {
  runtimeFactory,
  registerAgentRuntime,
  removeAgentRuntime,
  replaceAgentRuntime,
  fetchAgentRuntime,
  fetchCopilotRuntime,
  registerCopilotRuntime,
} from '../runtime/api';
import {
  deleteCopilotSession,
  resumeCopilotRuntime,
} from '../copilot/api';
import { PLUTON_PATH, PI_SESSION_PATH } from '../runtime/constants';

/**
 * Create a new pluton session by initializing a pi runtime and agent session. The
 * 'pluton' sessions are stored under ~/.pluton/sessions, the agent settings (config.json,
 * settings.json, auth.json) will be under ~/.pluton and the pi sessions created
 * will be ~/.pluton/pi/sessions
 *
 * @param cwd current working directory
 * @param title optional title of session
 * @param options optional parameters for pluton session creation
 * @returns pluton session object
 */
export async function createPlutonSession(
  cwd: string,
  title = 'New Session',
  options: CreatePlutonSessionOptions = {},
): Promise<PlutonSession> {
  // create new pi agent session runtime
  const runtime = await createAgentSessionRuntime(runtimeFactory, {
    cwd,
    agentDir: PLUTON_PATH, // settings manager places configs under ~/.pluton
    sessionManager: SessionManager.create(cwd, PI_SESSION_PATH), // creates pi sessions
  });

  try {
    const piSessionFilePath = runtime.session.sessionFile;

    if (!piSessionFilePath) {
      throw new Error('Pi session has no persisted session file');
    }

    // retrieve pi/pluton's settings manager
    const settingsManager = runtime.services.settingsManager;

    // resolve options in settings manager, if present
    if (options.config) {
      settingsManager.applyOverrides(options.config);
      await settingsManager.flush();
    }

    const now = Date.now();
    const conversationSession: PlutonConversationSession = {
      piSessionFilePath: piSessionFilePath,
      cwd,
      runtime: 'pi',
    };

    const plutonSession: PlutonSession = {
      id: crypto.randomUUID(),
      title,
      activeConversationSessionId: piSessionFilePath,
      sessions: [conversationSession],
      createdAt: now,
      updatedAt: now,
    };

    await savePlutonSession(plutonSession);
    registerAgentRuntime(plutonSession.id, runtime);

    return plutonSession;
  } catch (error) {
    await runtime.dispose();
    throw error;
  }
}

/**
 * Retrieve a Pluton Session with it's id
 *
 * @param id unique UUID for pluton session
 * @returns nullable pluton session object
 */
export function getPlutonSession(id: string): Promise<PlutonSession | null> {
  return loadPlutonSession(id);
}

/**
 * Retrieve all sessions with errors (if any) in descending
 * order of their updated timestamp
 *
 * @returns pair of sessions and errors
 */
export function listPlutonSessions(): Promise<ListPlutonSessionsResult> {
  return loadPlutonSessions();
}

/**
 * Update pluton session's title
 *
 * @param id unique UUID of pluton session
 * @param title new title of the pluton session
 * @returns updated pluton session object
 */
export async function renamePlutonSession(
  id: string,
  title: string,
): Promise<PlutonSession> {
  const session = await loadPlutonSession(id);

  if (!session) {
    throw new Error(`Pluton session not found: ${id}`);
  }

  const updatedSession: PlutonSession = {
    ...session,
    title,
    updatedAt: Date.now(),
  };

  await savePlutonSession(updatedSession);
  return updatedSession;
}

/**
 * Delete the pluton session by session ID and dispose off the agent runtime
 *
 * @param id unique UUID of pluton session
 */
export async function deletePlutonSession(id: string): Promise<void> {
  const session = await loadPlutonSession(id);

  if (!session) {
    throw new Error(`Pluton session not found: ${id}`);
  }

  const copilotSessionIds = session.sessions.flatMap((conversation) =>
    conversation.runtime === 'copilot' && conversation.copilotSessionId
      ? [conversation.copilotSessionId]
      : [],
  );

  await removeAgentRuntime(id);
  for (const copilotSessionId of copilotSessionIds) {
    await deleteCopilotSession(copilotSessionId);
  }
  await removePlutonSession(id);
}

/**
 * Create a new pluton conversation after a cwd change, in an
 * existing pluton session.
 *
 * @param options existing pluton session ID & new cwd
 * @returns updated pluton session object
 */
export async function createPlutonConversation(
  options: CreatePlutonConversationOptions,
): Promise<PlutonSession> {
  const existingPlutonSession = await getPlutonSession(options.plutonSessionId);
  if (!existingPlutonSession) {
    throw new Error(`Pluton session not found: ${options.plutonSessionId}`);
  }

  // fetch existing pi session path
  const existingPiSessionPath =
    existingPlutonSession.activeConversationSessionId;

  // RISK: Duplicates the parent session tree in newly made pi session
  const newPiRuntime = await createAgentSessionRuntime(runtimeFactory, {
    cwd: options.cwd,
    agentDir: PLUTON_PATH,
    // forking is done in new cwd, so that it preserves the tree of previous session
    sessionManager: SessionManager.forkFrom(
      existingPiSessionPath,
      options.cwd,
      PI_SESSION_PATH,
    ),
  });

  try {
    const newPiSessionFile = newPiRuntime.session.sessionFile;
    if (!newPiSessionFile) {
      throw new Error('Pi session has no persisted session file');
    }

    const newPlutonConversation: PlutonConversationSession = {
      cwd: options.cwd,
      piSessionFilePath: newPiSessionFile,
      parentSessionId: existingPiSessionPath,
      runtime: 'pi',
    };

    const updatedPlutonSession: PlutonSession = {
      ...existingPlutonSession,
      sessions: [...existingPlutonSession.sessions, newPlutonConversation],
      activeConversationSessionId: newPiSessionFile,
      updatedAt: Date.now(),
    };

    await savePlutonSession(updatedPlutonSession);
    await replaceAgentRuntime(updatedPlutonSession.id, newPiRuntime);
    return updatedPlutonSession;
  } catch (error) {
    await newPiRuntime.dispose();
    throw error;
  }
}

/**
 * Retrieve active conversation (pi session) of a pluton session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @returns pluton conversation object
 */
export async function getActiveConversationSession(
  plutonSessionId: string,
): Promise<PlutonConversationSession> {
  const plutonSession = await getPlutonSession(plutonSessionId);
  if (!plutonSession) {
    throw new Error(`Pluton session not found: ${plutonSessionId}`);
  }

  const activeConversation = plutonSession.sessions.find(
    (session) =>
      session.piSessionFilePath === plutonSession.activeConversationSessionId,
  );

  if (!activeConversation) {
    throw new Error(
      `Active conversation not found for pluton session: ${plutonSessionId}`,
    );
  }

  return activeConversation;
}

/**
 * Intialize/Retrieve pi agent runtime with existing pluton session
 *
 * @param plutonSessionId unique UUID for pluton session
 * @returns pluton session object
 */
export async function restorePlutonSession(
  plutonSessionId: string,
): Promise<PlutonSession> {
  const plutonSession = await loadPlutonSession(plutonSessionId);

  if (!plutonSession) {
    throw new Error(`Pluton session not found: ${plutonSessionId}`);
  }

  try {
    if (fetchCopilotRuntime(plutonSessionId)) {
      return plutonSession;
    }
    fetchAgentRuntime(plutonSessionId);
    return plutonSession;
  } catch {
    // runtime flushed due to a restart; restore it below
  }

  const activeConversation = plutonSession.sessions.find(
    (session) =>
      session.piSessionFilePath === plutonSession.activeConversationSessionId,
  );

  if (!activeConversation) {
    throw new Error(
      `Active conversation not found for Pluton session: ${plutonSessionId}`,
    );
  }

  if (activeConversation.runtime === 'copilot') {
    if (!activeConversation.copilotSessionId) {
      throw new Error('Copilot session ID is missing');
    }

    const copilotRuntime = await resumeCopilotRuntime(
      activeConversation.cwd,
      activeConversation.copilotSessionId,
      activeConversation.modelId,
      activeConversation.fusionTier,
      activeConversation.toolNames,
    );
    registerCopilotRuntime(plutonSessionId, copilotRuntime);
    return plutonSession;
  }

  const agentRuntime = await createAgentSessionRuntime(runtimeFactory, {
    cwd: activeConversation.cwd,
    agentDir: PLUTON_PATH,
    sessionManager: SessionManager.open(activeConversation.piSessionFilePath),
  });

  try {
    registerAgentRuntime(plutonSessionId, agentRuntime);
    return plutonSession;
  } catch (error) {
    await agentRuntime.dispose();
    throw error;
  }
}

/**
 * Update active conversation runtime metadata
 */
export async function updateConversationRuntime(
  plutonSessionId: string,
  updates: Partial<PlutonConversationSession>,
): Promise<void> {
  const plutonSession = await loadPlutonSession(plutonSessionId);
  if (!plutonSession) {
    throw new Error(`Pluton session not found: ${plutonSessionId}`);
  }

  const activeConversation = plutonSession.sessions.find(
    (session) =>
      session.piSessionFilePath === plutonSession.activeConversationSessionId,
  );
  if (!activeConversation) {
    throw new Error(
      `Active conversation not found for pluton session: ${plutonSessionId}`,
    );
  }

  Object.assign(activeConversation, updates);
  plutonSession.updatedAt = Date.now();
  await savePlutonSession(plutonSession);
}
