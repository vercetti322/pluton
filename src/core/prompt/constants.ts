import { homedir } from 'node:os';
import { join } from 'node:path';
import { PLUTON } from '../../sdk/runtime/constants';

/** ~/.pluton/skills */
export const PLUTON_SKILL_PATH = join(homedir(), PLUTON, 'skills');

/** ~/.pluton/prompts */
export const PLUTON_PROMPT_PATH = join(homedir(), PLUTON, 'prompts');

/** instruction files for all harnesses */
export const INSTRUCTION_FILES = [
  'AGENTS.md',
  'CLAUDE.md',
  'COPILOT.md',
  'GEMINI.md',
  '.github/copilot-instructions.md',
  '.claude/CLAUDE.md',
];
