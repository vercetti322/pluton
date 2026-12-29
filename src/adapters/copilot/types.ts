import type {
  CopilotSession,
  FusionTier,
  Model as CopilotModel,
  SessionEvent,
  CopilotClient,
  Attachment,
  AssistantMessageToolRequest,
  CurrentToolMetadata,
  MessageOptions,
} from '@microsoft/copilot-sdk';
import type { PlutonCopilotSessionAdapter } from './adapter';

/** copilot's thinking levels */
export type PlutonCopilotThinkingLevel = 'low' | 'medium' | 'high' | 'xhigh';

/** copilot's model alias */
export type PlutonCopilotModel = CopilotModel;

/** copilot's built-in tool alias */
export type PlutonCopilotToolMetadata = CurrentToolMetadata;

/** copilot's fusion tiers alias */
export type PlutonCopilotFusionTierId = FusionTier;

/** singleton copilot client alias */
export type PlutonCopilotClient = CopilotClient;

/** details on fusion tier for UI */
export type PlutonCopilotFusionTier = {
  id: string;
  label: string;
  description?: string;
  enabled: boolean;
};

/** list of copilot's models and fusion tiers available */
export type PlutonCopilotModelCatalog = {
  models: PlutonCopilotModel[];
  fusionTiers: PlutonCopilotFusionTier[];
};

/** type alias for copilot's callback event type */
export type PlutonCopilotSessionEvent = SessionEvent;

/** type alias for copilot agent session */
export type PlutonCopilotSdkSession = CopilotSession;

/** wrapper for copilot session runtime */
export type PlutonCopilotSessionRuntime = {
  cwd: string;
  sessionId: string;
  accountLogin?: string;
  session: PlutonCopilotSessionAdapter;
  dispose(): Promise<void>;
};

/** options for creating new copilot session */
export interface CreateCopilotSessionOptions {
  cwd: string;
  modelId?: string;
  fusionTier?: PlutonCopilotFusionTierId;
  toolNames?: readonly string[];
  onEvent?: (event: PlutonCopilotSessionEvent) => void;
}

export interface ResumeCopilotSessionOptions extends CreateCopilotSessionOptions {
  sessionId: string;
  accountLogin?: string;
  thinkingLevel?: PlutonCopilotThinkingLevel;
}

/** type alias for copilot login options */
export type PlutonCopilotAuthBeginOptions = Parameters<
  PlutonCopilotClient['rpc']['account']['authenticate']['begin']
>[0];

/** type alias for advance of selected copilot auth flow */
export type PlutonCopilotAuthAdvanceOptions = Parameters<
  PlutonCopilotClient['rpc']['account']['authenticate']['advance']
>[0];

/** type alias for copilot's user/assistant message */
export interface PlutonCopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  reasoning?: string;
  model?: string;
  toolRequests?: AssistantMessageToolRequest[];
  attachments?: Attachment[];
}

/** type alias for copilot prompt options */
export interface PlutonCopilotPromptOptions {
  prompt: string;
  attachments?: MessageOptions['attachments'];
  onDelta?: (delta: string) => void;
}

export interface PlutonCopilotToolExecution {
  id: string;
  name: string;
  arguments?: Record<string, unknown>;
  output?: string;
  result?: unknown;
  error?: string;
  progress?: string;
  status: 'running' | 'completed' | 'failed';
}

/** copilot chat message for UI */
export interface PlutonCopilotChatMessage {
  id: string;
  sdkMessageId?: string;
  role: 'user' | 'assistant';
  content: string;
  reasoning?: string;
  model?: string;
  outputTokens?: number;
  intent?: string;
  tools?: PlutonCopilotToolExecution[];
  status: 'streaming' | 'completed' | 'error';
}
