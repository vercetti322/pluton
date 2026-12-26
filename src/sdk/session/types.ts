import { ThinkingLevel } from '@earendil-works/pi-ai';
import type { PlutonCopilotFusionTierId } from '../copilot/types';
import type { PlutonProviderId } from '../auth/types';

/** Custom defined as not exported from @earendil-works/pi-coding-agent */
export type SessionListProgress = (loaded: number, total: number) => void;

/** Custom session type dervided from Pi cwd sessions scoped to same logical session */
export interface PlutonSession {
  id: string;
  title: string;
  activeConversationSessionId: string;
  sessions: PlutonConversationSession[];
  createdAt: number;
  updatedAt: number;
}

/** Pluton session creation options from PlutonConfig */
export interface CreatePlutonSessionOptions {
  config?: Partial<PlutonSessionConfig>;
}

/** Pluton interface around singular Pi session (scoped to cwd) */
export interface PlutonConversationSession {
  cwd: string;
  piSessionFilePath: string;
  parentSessionId?: string;
  runtime?: 'pi' | 'copilot';
  copilotSessionId?: string;
  provider?: PlutonProviderId;
  modelId?: string;
  fusionTier?: PlutonCopilotFusionTierId;
  toolNames?: readonly string[];
}

/** Pluton wrapper around Pi's session config */
export interface PlutonSessionConfig {
  model?: string;
  thinkingLevel?: ThinkingLevel;
  tools?: string[];
  excludeTools?: string[];
  skills?: string[];
  temperature?: number;
  maxTokens?: number;
  contextWindow?: number;
}

/** list pluton sessions result */
export interface ListPlutonSessionsResult {
  sessions: PlutonSession[];
  errors: {
    file: string;
    error: string;
  }[];
}

/** create new pluton conversation (pi session) in a pluton session */
export interface CreatePlutonConversationOptions {
  plutonSessionId: string;
  cwd: string;
}
