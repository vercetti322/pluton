import type { CopilotSession, SessionEvent } from '@microsoft/copilot-sdk';
import type {
  PlutonCopilotFusionTierId,
  PlutonCopilotMessage,
  PlutonCopilotThinkingLevel,
  PlutonCopilotToolMetadata,
} from './types';

/**
 * Pluton's class for adapting Copilot SDK API's
 */
export class PlutonCopilotSessionAdapter {
  private pendingTurn?: Promise<void>;

  constructor(
    private readonly sdkSession: CopilotSession,
    private modelId: string,
    private fusionTier?: PlutonCopilotFusionTierId,
    private thinkingLevel?: PlutonCopilotThinkingLevel,
  ) {}

  async prompt(text: string): Promise<void> {
    const turn = this.sdkSession
      .sendAndWait({ prompt: text })
      .then(() => undefined);

    this.pendingTurn = turn;

    try {
      await turn;
    } finally {
      if (this.pendingTurn === turn) {
        this.pendingTurn = undefined;
      }
    }
  }

  async abort(): Promise<void> {
    await this.sdkSession.abort();
  }

  async waitForIdle(): Promise<void> {
    await this.pendingTurn;
  }

  async getMessages(): Promise<PlutonCopilotMessage[]> {
    const events = await this.sdkSession.getEvents();

    return events.flatMap((event): PlutonCopilotMessage[] => {
      if (event.type === 'user.message') {
        return [
          {
            id: event.data.messageId ?? event.id,
            role: 'user' as const,
            content: event.data.content,
            timestamp: event.timestamp,
            attachments: event.data.attachments,
          },
        ];
      }

      if (event.type === 'assistant.message') {
        return [
          {
            id: event.data.messageId,
            role: 'assistant' as const,
            content: event.data.content,
            timestamp: event.timestamp,
            reasoning: event.data.reasoningText,
            model: event.data.model,
            toolRequests: event.data.toolRequests,
          },
        ];
      }

      return [];
    });
  }

  subscribe(listener: (event: SessionEvent) => void): () => void {
    return this.sdkSession.on(listener);
  }

  async setModel(
    modelId: string,
    fusionTier?: PlutonCopilotFusionTierId,
  ): Promise<void> {
    const previousModel = this.modelId;
    const previousTier = this.fusionTier;

    this.modelId = modelId;
    this.fusionTier = fusionTier;

    try {
      await this.applyModelSettings();
    } catch (error) {
      this.modelId = previousModel;
      this.fusionTier = previousTier;
      throw error;
    }
  }

  getCurrentModel() {
    return {
      provider: 'github-copilot' as const,
      id: this.modelId,
      fusionTier: this.fusionTier,
    };
  }

  async setThinkingLevel(level: PlutonCopilotThinkingLevel): Promise<void> {
    const previousLevel = this.thinkingLevel;
    this.thinkingLevel = level;

    try {
      await this.applyModelSettings();
    } catch (error) {
      this.thinkingLevel = previousLevel;
      throw error;
    }
  }

  getThinkingLevel(): PlutonCopilotThinkingLevel | undefined {
    return this.thinkingLevel;
  }

  async compact(): Promise<void> {
    await this.sdkSession.rpc.history.compact();
  }

  async getAllTools(): Promise<PlutonCopilotToolMetadata[]> {
    const metadata = await this.sdkSession.rpc.tools.getCurrentMetadata();
    return metadata.tools ?? [];
  }

  async dispose(): Promise<void> {
    await this.sdkSession.disconnect();
  }

  private async applyModelSettings(): Promise<void> {
    await this.sdkSession.setModel(this.modelId, {
      ...(this.fusionTier ? { fusionTier: this.fusionTier } : {}),
      ...(this.thinkingLevel ? { reasoningEffort: this.thinkingLevel } : {}),
    });
  }
}
