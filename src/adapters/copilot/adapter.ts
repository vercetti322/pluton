import type { CopilotSession, SessionEvent } from '@microsoft/copilot-sdk';
import type {
  PlutonCopilotFusionTierId,
  PlutonCopilotMessage,
  PlutonCopilotPromptOptions,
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
    private model: string,
    private fusionTier?: PlutonCopilotFusionTierId,
    private thinkingLevel?: PlutonCopilotThinkingLevel,
  ) {}

  /**
   * Prompt the copilot runtime for a response with options
   * for attaching image, referencing files, etc.
   *
   * @param options text prompt and optional attachments
   */
  async prompt(options: PlutonCopilotPromptOptions): Promise<void> {
    const unsubscribe = options.onDelta
      ? this.subscribe((event) => {
          if (event.type === 'assistant.message_delta') {
            options.onDelta?.(event.data.deltaContent);
          }
        })
      : undefined;

    const turn = this.sdkSession
      .sendAndWait({
        prompt: options.prompt,
        attachments: options.attachments,
      })
      .then(() => undefined);

    this.pendingTurn = turn;

    try {
      await turn;
    } finally {
      unsubscribe?.();

      if (this.pendingTurn === turn) {
        this.pendingTurn = undefined;
      }
    }
  }

  /**
   * Abort the existing copilot turn
   */
  async abort(): Promise<void> {
    await this.sdkSession.abort();
  }

  async waitForIdle(): Promise<void> {
    await this.pendingTurn;
  }

  /**
   * Retrieve list of user/assistant messages
   * in a copilot session
   *
   * @returns list of copilot messages
   */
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

  async setModel(model: string): Promise<void> {
    const previousModel = this.model;
    this.model = model;

    try {
      await this.applyModelSettings();
    } catch (error) {
      this.model = previousModel;
      throw error;
    }
  }

  async setFusionTier(fusionTier: PlutonCopilotFusionTierId): Promise<void> {
    await this.sdkSession.setFusionTier(fusionTier);
    this.fusionTier = fusionTier;
  }

  getCurrentModel() {
    return {
      provider: 'github-copilot' as const,
      id: this.model,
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
    await this.sdkSession.setModel(this.model, {
      ...(this.fusionTier ? { fusionTier: this.fusionTier } : {}),
      ...(this.thinkingLevel ? { reasoningEffort: this.thinkingLevel } : {}),
    });
  }
}
