import { DefaultResourceLoader } from '@earendil-works/pi-coding-agent';
import { PLUTON_PATH } from '../../sdk/runtime/constants';
import { PromptContext, PromptInstruction } from './types';
import os from 'node:os';
import { readFile } from 'node:fs/promises';

import {
  INSTRUCTION_FILES,
  PLUTON_PROMPT_PATH,
  PLUTON_SKILL_PATH,
} from './constants';
import { join } from 'node:path';

/**
 * Intialize resources for system prompt
 * like skills, prompt templates, agent files, etc.
 *
 * @param cwd current workind directory
 * @returns resources object
 */
export async function initResources(cwd: string) {
  const loader = new DefaultResourceLoader({
    cwd,
    agentDir: PLUTON_PATH,
    // support existing codebase for users
    additionalSkillPaths: [
      PLUTON_SKILL_PATH,
      join(cwd, '.claude', 'skills'),
      join(cwd, '.github', 'skills'),
      join(cwd, '.pluton', 'skills'),
    ],
    additionalPromptTemplatePaths: [
      PLUTON_PROMPT_PATH,
      join(cwd, '.claude', 'prompts'),
      join(cwd, '.github', 'prompts'),
      join(cwd, '.pluton', 'prompts'),
    ],
  });

  await loader.reload();

  // loading resources
  const { skills, diagnostics: skillDiagnostics } = loader.getSkills();
  const { agentsFiles } = loader.getAgentsFiles();
  const { prompts, diagnostics: promptDiagnostics } = loader.getPrompts();

  // have more instruction files from other harnesses
  const additionalInstructions = (
    await Promise.all(
      INSTRUCTION_FILES.map((file) => loadInstructionFile(cwd, file)),
    )
  ).filter((file): file is PromptInstruction => file !== undefined);

  const allAgentsFiles = [
    ...agentsFiles,
    ...additionalInstructions.filter(
      (extra: PromptInstruction) =>
        !agentsFiles.some((base) => base.path === extra.path),
    ),
  ];

  return {
    loader,
    skills,
    agentsFiles: allAgentsFiles,
    prompts,
    diagnostics: {
      skills: skillDiagnostics,
      prompts: promptDiagnostics,
    },
  };
}

/**
 * Build prompt context object
 *
 * @param cwd current workind directory
 * @param resources prompts, skills, agent instructions
 * @returns prompt context object
 */
export function buildPromptContext(
  cwd: string,
  resources: Awaited<ReturnType<typeof initResources>>,
): PromptContext {
  return {
    cwd,
    dateTime: new Date().toISOString(),
    instructions: resources.agentsFiles.map(({ path, content }) => ({
      path,
      content,
    })),
    skills: resources.skills.map(({ name, description }) => ({
      name,
      description,
    })),
    environment: {
      platform: process.platform,
      homeDir: os.homedir(),
      tempDir: os.tmpdir(),
    },
  };
}

async function loadInstructionFile(
  cwd: string,
  fileName: string,
): Promise<PromptInstruction | undefined> {
  const path = join(cwd, fileName);

  try {
    const content = await readFile(path, 'utf8');
    return { path, content };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined;
    }

    throw error;
  }
}
