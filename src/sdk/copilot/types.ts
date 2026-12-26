import type {
  CopilotSession,
  FusionTier,
  Model as CopilotModel,
  SessionEvent,
} from '@microsoft/copilot-sdk';

export type PlutonCopilotModel = CopilotModel;
export type PlutonCopilotFusionTierId = FusionTier;

export type PlutonCopilotFusionTier = {
  id: string;
  label: string;
  description?: string;
  enabled: boolean;
};

export type PlutonCopilotModelCatalog = {
  models: PlutonCopilotModel[];
  fusionTiers: PlutonCopilotFusionTier[];
};

export type PlutonCopilotSessionEvent = SessionEvent;

export type PlutonCopilotSessionRuntime = {
  kind: 'copilot';
  cwd: string;
  sessionId: string;
  toolNames: readonly string[];
  session: {
    prompt(text: string): Promise<void>;
    abort(): Promise<void>;
    waitForIdle(): Promise<void>;
    getMessages(): PlutonCopilotSessionEvent[];
    subscribe(listener: (event: PlutonCopilotSessionEvent) => void): () => void;
    setModel(
      modelId: string,
      fusionTier?: PlutonCopilotFusionTierId,
    ): Promise<void>;
    getCurrentModel(): {
      provider: 'github-copilot';
      id: string;
      fusionTier?: string;
    };
    compact(): Promise<never>;
    getAllTools(): [];
  };
  dispose(): Promise<void>;
};

export type PlutonCopilotSdkSession = CopilotSession;
