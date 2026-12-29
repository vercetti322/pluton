import type { CopilotSession } from '@microsoft/copilot-sdk';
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
    const turn = this.sdkSession
      .sendAndWait({
        prompt: options.prompt,
        attachments: options.attachments,
      })
      .then(() => undefined);

    await turn;
  }

  /**
   * Abort the existing copilot turn
   */
  async abort(): Promise<void> {
    await this.sdkSession.abort();
  }

  /**
   * Retrieve list of user/assistant messages
   * in a copilot session
   *
   * @returns list of copilot messages
   */
  async getMessages(): Promise<PlutonCopilotMessage[]> {
    const events = await this.sdkSession.getEvents();
    const messages: PlutonCopilotMessage[] = [];
    const toolMessageIndexes = new Map<string, number>();

    for (const event of events) {
      if (event.type === 'user.message') {
        messages.push({
          id: event.data.messageId ?? event.id,
          role: 'user',
          content: event.data.content,
          timestamp: event.timestamp,
          attachments: event.data.attachments,
        });
        continue;
      }

      if (event.type === 'assistant.message') {
        messages.push({
          id: event.data.messageId,
          role: 'assistant',
          content: event.data.content,
          timestamp: event.timestamp,
          reasoning: event.data.reasoningText,
          model: event.data.model,
          toolRequests: event.data.toolRequests,
        });
        continue;
      }

      if (event.type === 'tool.execution_start') {
        const messageIndex = messages.findLastIndex(
          (message) => message.role === 'assistant',
        );
        if (messageIndex === -1) continue;

        const tool = {
          id: event.data.toolCallId,
          name: event.data.toolName,
          arguments:
            event.data.arguments &&
            typeof event.data.arguments === 'object' &&
            !Array.isArray(event.data.arguments)
              ? event.data.arguments
              : undefined,
          status: 'running' as const,
        };

        messages[messageIndex].tools = [
          ...(messages[messageIndex].tools ?? []),
          tool,
        ];
        toolMessageIndexes.set(event.data.toolCallId, messageIndex);
        continue;
      }

      if (event.type === 'tool.execution_complete') {
        const messageIndex = toolMessageIndexes.get(event.data.toolCallId);
        if (messageIndex === undefined) continue;

        const finalOutput =
          event.data.result?.detailedContent ?? event.data.result?.content;

        messages[messageIndex].tools = (messages[messageIndex].tools ?? []).map(
          (tool) =>
            tool.id === event.data.toolCallId
              ? {
                  ...tool,
                  output: finalOutput ?? tool.output,
                  result: event.data.result,
                  error: event.data.error?.message,
                  status: event.data.success ? 'completed' : 'failed',
                }
              : tool,
        );
      }
    }

    // A tool still marked running in the event log did not complete before
    // the session was persisted or interrupted. Never restore it as active.
    for (const message of messages) {
      message.tools = message.tools?.map((tool) =>
        tool.status === 'running'
          ? { ...tool, status: 'failed', error: tool.error ?? 'Execution did not complete.' }
          : tool,
      );
    }

    return messages;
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

  async getUsageMetrics() {
    return this.sdkSession.rpc.usage.getMetrics();
  }

  async getContextInfo() {
    return this.sdkSession.rpc.metadata.contextInfo({
      promptTokenLimit: 0,
      outputTokenLimit: 0,
    });
  }

  async getAllTools(): Promise<PlutonCopilotToolMetadata[]> {
    const metadata = await this.sdkSession.rpc.tools.getCurrentMetadata();
    return metadata.tools ?? [];
  }

  async dispose(): Promise<void> {
    await this.sdkSession.disconnect();
  }

  private async applyModelSettings(): Promise<void> {
    const supportsFusionTier = this.model === 'fusion' || this.model === 'auto';

    await this.sdkSession.setModel(this.model, {
      ...(supportsFusionTier && this.fusionTier
        ? { fusionTier: this.fusionTier }
        : {}),
      ...(this.thinkingLevel ? { reasoningEffort: this.thinkingLevel } : {}),
    });
  }
}
