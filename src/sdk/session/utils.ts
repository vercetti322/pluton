import fs, { readFile, mkdir, readdir } from 'node:fs/promises';
import path, { join } from 'node:path';
import { ListPlutonSessionsResult, PlutonSession } from './types';
import { PLUTON_SESSION_PATH } from '../runtime/constants';

export async function savePlutonSession(session: PlutonSession): Promise<void> {
  await fs.mkdir(PLUTON_SESSION_PATH, { recursive: true });
  const jsonContent = JSON.stringify(session, null, 2);

  const filePath = path.join(PLUTON_SESSION_PATH, `${session.id}.json`);
  await fs.writeFile(filePath, jsonContent, 'utf-8');
}

export async function removePlutonSession(sessionId: string): Promise<void> {
  const sessionPath = path.join(PLUTON_SESSION_PATH, `${sessionId}.json`);
  await fs.unlink(sessionPath);
}

export async function loadPlutonSession(
  sessionId: string,
): Promise<PlutonSession | null> {
  const sessionPath = path.join(PLUTON_SESSION_PATH, `${sessionId}.json`);

  try {
    const content = await readFile(sessionPath, 'utf-8');
    return JSON.parse(content) as PlutonSession;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return null;
    }

    throw error;
  }
}

export async function loadPlutonSessions(): Promise<ListPlutonSessionsResult> {
  await mkdir(PLUTON_SESSION_PATH, { recursive: true });
  const sessionFiles = await readdir(PLUTON_SESSION_PATH);

  const results = await Promise.allSettled(
    sessionFiles
      .filter((file) => file.endsWith('.json'))
      .map(async (file) => {
        const content = await readFile(
          join(PLUTON_SESSION_PATH, file),
          'utf-8',
        );

        return JSON.parse(content) as PlutonSession;
      }),
  );

  const sessions: PlutonSession[] = [];
  const errors: ListPlutonSessionsResult['errors'] = [];

  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      sessions.push(result.value);
    } else {
      errors.push({
        file: sessionFiles[index],
        error:
          result.reason instanceof Error
            ? result.reason.message
            : String(result.reason),
      });
    }
  });

  sessions.sort((s1, s2) => s2.updatedAt - s1.updatedAt);
  return { sessions, errors };
}
