/** pluton's supported agent harneses */
export type PlutonHarness = 'pi' | 'github-copilot' | 'claude-code';

export interface PlutonSession {
  id: string;
  title: string;
  cwd: string;
  harness: PlutonHarness;
  harnessSessionId?: string;
  activeAt: number;
  createdAt: number;
  updatedAt: number;
}

export type CreatePlutonSessionInput = {
  title?: string;
  cwd: string;
  harness: PlutonHarness;
  harnessSessionId?: string;
};

export type UpdatePlutonSessionInput = Partial<
  Pick<PlutonSession, 'title' | 'cwd' | 'harnessSessionId'>
>;
