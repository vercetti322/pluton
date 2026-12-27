import type {
  CopilotSession,
  FusionTier,
  Model as CopilotModel,
  SessionEvent,
  CopilotClient,
  Attachment,
  AssistantMessageToolRequest,
  CurrentToolMetadata,
} from '@microsoft/copilot-sdk';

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
  toolNames: readonly string[];

  session: {
    prompt(text: string): Promise<void>;
    abort(): Promise<void>;
    waitForIdle(): Promise<void>;
    getMessages(): Promise<PlutonCopilotMessage[]>;
    subscribe(listener: (event: SessionEvent) => void): () => void;
    setModel(modelId: string, fusionTier?: FusionTier): Promise<void>;
    getCurrentModel(): {
      provider: 'github-copilot';
      id: string;
      fusionTier?: FusionTier;
    };
  };

  dispose(): Promise<void>;
};

/** options for creating new copilot session */
export interface CreateCopilotSessionOptions {
  cwd: string;
  modelId?: string;
  fusionTier?: PlutonCopilotFusionTierId;
  toolNames?: readonly string[];
}

export interface ResumeCopilotSessionOptions extends CreateCopilotSessionOptions {
  sessionId: string;
}

/** pluton defaults for the copilot runtime */
export interface PlutonCopilotConfig {
  defaultModel: string;
  defaultFusionTier: PlutonCopilotFusionTierId;
  systemMessage: string;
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
