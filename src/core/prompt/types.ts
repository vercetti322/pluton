import { DefaultResourceLoader } from '@earendil-works/pi-coding-agent';

export interface PromptContext {
  cwd: string;
  instructions: PromptInstruction[];
  skills: PromptSkill[];
  environment: PromptEnvironment;
  dateTime: string;
}

export interface PromptEnvironment {
  platform: NodeJS.Platform;
  homeDir: string;
  tempDir: string;
}

export interface PromptInstruction {
  path: string;
  content: string;
}

export interface PromptSkill {
  name: string;
  description: string;
}

type ResourceLoader = InstanceType<typeof DefaultResourceLoader>;

export interface PlutonResources {
  skills: ReturnType<ResourceLoader['getSkills']>['skills'];
  instructions: ReturnType<ResourceLoader['getAgentsFiles']>['agentsFiles'];
  prompts: ReturnType<ResourceLoader['getPrompts']>['prompts'];

  diagnostics: {
    skills: ReturnType<ResourceLoader['getSkills']>['diagnostics'];
    prompts: ReturnType<ResourceLoader['getPrompts']>['diagnostics'];
  };
}
