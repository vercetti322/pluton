import { mkdir, readdir, readFile, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';

import type {
  PlutonSession,
  CreatePlutonSessionInput,
  UpdatePlutonSessionInput,
  PlutonHarnessId,
} from './types';
import { PLUTON_SESSION_PATH, SUPPORTED_HARNESSES } from './constants';
import { getCopilotAccounts } from '../adapters/copilot/auth';
import { fetchCopilotClient } from '../adapters/copilot/runtime';

/**
 * Create a new Pluton session in current cwd.
 *
 * @param input pluton session defaults
 * @returns
 */
export async function createSession(
  input: CreatePlutonSessionInput,
): Promise<PlutonSession> {
  const now = Date.now();

  const session: PlutonSession = {
    id: crypto.randomUUID(),
    title: input.title ?? 'New Session',
    cwd: input.cwd,
    harness: input.harness,
    activeAt: now,
    harnessSessionId: input.harnessSessionId,
    harnessMetadata: input.harnessMetadata,
    createdAt: now,
    updatedAt: now,
  };

  await saveSession(session);
  return session;
}

/**
 * Retrieve a Pluton session by ID.
 *
 * @param id unique UUID for pluton session
 * @returns pluton session (if present)
 */
export async function getSession(id: string): Promise<PlutonSession | null> {
  try {
    const content = await readFile(getSessionPath(id), 'utf-8');
    return JSON.parse(content) as PlutonSession;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null;
    }

    throw error;
  }
}

/**
 * Retrieve all the Pluton sessions sorted by
 * last updated time.
 *
 * @returns pluton sessions list
 */
export async function listSessions(): Promise<PlutonSession[]> {
  await mkdir(PLUTON_SESSION_PATH, { recursive: true });
  const files = await readdir(PLUTON_SESSION_PATH);

  const sessions = await Promise.all(
    files
      .filter((file) => file.endsWith('.json'))
      .map(async (file) => {
        const content = await readFile(
          join(PLUTON_SESSION_PATH, file),
          'utf-8',
        );

        return JSON.parse(content) as PlutonSession;
      }),
  );

  return sessions.sort((a, b) => b.updatedAt - a.updatedAt);
}

/**
 * Update the Pluton session metadata.
 *
 * @param id unique UUID for pluton session
 * @param updates params (title, cwd or harness ID)
 * @returns updated pluton session
 */
export async function updateSession(
  id: string,
  updates: UpdatePlutonSessionInput,
): Promise<PlutonSession> {
  const session = await getSession(id);

  if (!session) {
    throw new Error(`Pluton Session not found: ${id}`);
  }

  const updatedSession: PlutonSession = {
    ...session,
    ...updates,
    harnessMetadata: updates.harnessMetadata
      ? {
          ...session.harnessMetadata,
          ...updates.harnessMetadata,
        }
      : session.harnessMetadata,
    updatedAt: Date.now(),
  };

  await saveSession(updatedSession);
  return updatedSession;
}

/**
 * Delete a pluton session
 *
 * @param id unique UUID for pluton session
 */
export async function deleteSession(id: string): Promise<void> {
  const session = await getSession(id);

  if (!session) {
    throw new Error(`Session not found: ${id}`);
  }

  await unlink(getSessionPath(id));
}

/**
 * Mark a pluton session as active.
 *
 * @param id unique UUID for pluton session
 */
export async function setActiveSession(id: string): Promise<void> {
  await updateSession(id, {
    activeAt: Date.now(),
  });
}

export async function getAllAuthStatuses(): Promise<
  Record<PlutonHarnessId, boolean>
> {
  const statuses = await Promise.all(
    SUPPORTED_HARNESSES.map(async (harness) => {
      if (harness.id === 'github-copilot') {
        const client = await fetchCopilotClient();
        const accounts = await getCopilotAccounts(client);
        return [harness.id, accounts.length > 0] as const;
      } else {
        return [harness.id, false] as const;
      }
    }),
  );

  return Object.fromEntries(statuses) as Record<PlutonHarnessId, boolean>;
}

/**
 * Retrieve the active pluton session.
 *
 * @returns pluton session (if any)
 */
export async function getActiveSession(): Promise<PlutonSession | null> {
  const sessions = await listSessions();
  return sessions.toSorted((a, b) => b.activeAt - a.activeAt)[0] ?? null;
}

function getSessionPath(id: string): string {
  return join(PLUTON_SESSION_PATH, `${id}.json`);
}

async function saveSession(session: PlutonSession): Promise<void> {
  await mkdir(PLUTON_SESSION_PATH, { recursive: true });

  await writeFile(
    getSessionPath(session.id),
    JSON.stringify(session, null, 2),
    'utf-8',
  );
}
