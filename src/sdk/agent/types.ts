import { ImageContent } from '@earendil-works/pi-ai';
import { AgentSession } from '@earendil-works/pi-coding-agent';
import type { PlutonCopilotSessionEvent } from '../copilot/types';
import { PlutonThinkingLevel } from '../settings/types';

/** pi's prompt options wrapped */
export interface PlutonPromptOptions {
  expandPromptTemplates?: boolean;
  images?: ImageContent[];
  streamingBehaviour?: 'steer' | 'followUp';
  source?: 'interactive';
}

/** type alias for pi's agent message */
export type PlutonMessage =
  | AgentSession['messages'][number]
  | PlutonCopilotSessionEvent;

/** type alias for pi's compaction result */
export type PlutonCompactionResult = Awaited<
  ReturnType<AgentSession['compact']>
>;

/** type for current model config */
export type PlutonCurrentModel = {
  provider: string;
  id: string;
  thinkingLevel?: PlutonThinkingLevel;
  fusionTier?: string;
};

/** type alias for pi's tool info */
export type PlutonToolInfo = ReturnType<AgentSession['getAllTools']>[number];

/** type alias for pi's agent listener */
export type PlutonEventListener = (event: unknown) => void;
