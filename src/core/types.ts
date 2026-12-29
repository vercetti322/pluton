/** pluton's supported agent harneses */
export type PlutonHarness = {
  id: PlutonHarnessId;
  name: string;
};

export interface PlutonCopilotSessionMetadata {
  selectedModelId: string;
  fusionTier?: string;
  thinkingLevel?: string;
  activeLogin?: string;
}

export type PlutonHarnessId =
  | 'github-copilot'
  | 'openai-codex'
  | 'opencode'
  | 'claude-code';

export interface PlutonSession {
  id: string;
  title: string;
  cwd: string;
  harness: PlutonHarness;
  harnessSessionId?: string;
  harnessMetadata?: {
    copilot?: PlutonCopilotSessionMetadata;
  };
  activeAt: number;
  createdAt: number;
  updatedAt: number;
}

export type CreatePlutonSessionInput = {
  title?: string;
  cwd: string;
  harness: PlutonHarness;
  harnessSessionId?: string;
  harnessMetadata?: NonNullable<PlutonSession['harnessMetadata']>;
};

export type UpdatePlutonSessionInput = Partial<
  Pick<
    PlutonSession,
    'title' | 'cwd' | 'harnessSessionId' | 'activeAt' | 'harnessMetadata'
  >
>;
