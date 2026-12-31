import {
  PlutonCopilotSessionEvent,
  PlutonCopilotChatMessage,
  PlutonCopilotModel,
  PlutonCopilotFusionTierId,
} from '../../adapters/copilot/types';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlutonCopilotSessionAdapter } from '../../adapters/copilot/adapter';
import { PlutonSession } from '../../core/types';
import { updateSession } from '../../core/api';
import {
  createCopilotSessionRuntime,
  deleteCopilotSessionData,
} from '../../adapters/copilot/runtime';
import type { CopilotReadyStartup } from '../startup';
import { emitStartupEvent, subscribeStartupEvents } from '../startup';

interface PlutonCopilotSessionState {
  messages: PlutonCopilotChatMessage[];
  isLoading: boolean;
  isReady: boolean;
  error: string | null;
  activity?: string | null;
  aiCredits?: number;
  aiCreditsStatus?: 'complete' | 'partial' | 'unavailable';
  fusionTier?: PlutonCopilotFusionTierId;
  accountLogin?: string;
  selectedModel?: string;
  selectedModelId?: string;
  resolvedTurnModel?: string;
  context?: { currentTokens: number; tokenLimit: number };
  title?: string;
  thinkingLevel?: string;
  plutonSession: PlutonSession | null;
}

export function useCopilotSession(startup: CopilotReadyStartup) {
  const sessionRef = useRef<PlutonCopilotSessionAdapter | null>(null);
  const sessionIdRef = useRef(startup.runtime.sessionId);
  const messageIdRef = useRef(0);
  const modelCatalogRef = useRef<PlutonCopilotModel[]>([]);
  const turnStartedAtRef = useRef<number | null>(null);

  const [state, setState] = useState<PlutonCopilotSessionState>({
    messages: startup.messages,
    isLoading: false,
    isReady: true,
    error: null,
    accountLogin: startup.runtime.accountLogin,
    selectedModel: startup.currentModel.id === 'fusion'
      ? 'Copilot Fusion'
      : startup.catalog.models.find((model) => model.id === startup.currentModel.id)?.name ?? startup.currentModel.id,
    selectedModelId: startup.currentModel.id,
    fusionTier: startup.currentModel.id === 'fusion' ? startup.currentModel.fusionTier : undefined,
    thinkingLevel: startup.runtime.session.getThinkingLevel(),
    plutonSession: startup.plutonSession,
  });

  const selectModel = useCallback(
    async (model: string) => {
      const session = sessionRef.current;

      if (!session) {
        throw new Error('Copilot session is not ready.');
      }

      await session.setModel(model);
      const currentModel = session.getCurrentModel();

      // Persist the selected model in Pluton session metadata
      const plutonSession = state.plutonSession;

      if (plutonSession) {
        const updatedSession = await updateSession(plutonSession.id, {
          harnessMetadata: {
            ...plutonSession.harnessMetadata,
            copilot: {
              ...plutonSession.harnessMetadata?.copilot,
              selectedModelId: currentModel.id,
              fusionTier: currentModel.fusionTier,
            },
          },
        });

        setState((current) => ({
          ...current,
          plutonSession: updatedSession,
        }));
      }

      setState((current) => ({
        ...current,
        selectedModelId: currentModel.id,
        selectedModel:
          currentModel.id === 'fusion'
            ? 'Copilot Fusion'
            : (modelCatalogRef.current.find(
                (model) => model.id === currentModel.id,
              )?.name ?? currentModel.id),
        fusionTier:
          currentModel.id === 'fusion' ? currentModel.fusionTier : undefined,
      }));
    },
    [state.plutonSession],
  );

  const renameSession = useCallback(
    async (title: string) => {
      const plutonSession = state.plutonSession;
      if (!plutonSession) {
        throw new Error('Pluton session is not ready.');
      }

      const updatedSession = await updateSession(plutonSession.id, { title });
      setState((current) => ({
        ...current,
        title,
        plutonSession: updatedSession,
      }));
    },
    [state.plutonSession],
  );

  const selectFusionTier = useCallback(
    async (tier: PlutonCopilotFusionTierId) => {
      const session = sessionRef.current;

      if (!session || state.selectedModel !== 'Copilot Fusion') {
        throw new Error('Fusion must be selected to change its tier.');
      }

      await session.setFusionTier(tier);
      const plutonSession = state.plutonSession;

      if (plutonSession) {
        const updatedSession = await updateSession(plutonSession.id, {
          harnessMetadata: {
            ...plutonSession.harnessMetadata,
            copilot: {
              ...plutonSession.harnessMetadata!.copilot!,
              fusionTier: tier,
            },
          },
        });

        setState((current) => ({
          ...current,
          plutonSession: updatedSession,
        }));
      }

      setState((current) => ({
        ...current,
        fusionTier: tier,
      }));
    },
    [state.selectedModel, state.plutonSession],
  );

  const refreshUsage = useCallback(async () => {
    const session = sessionRef.current;
    if (!session) return;

    try {
      const metrics = await session.getUsageMetrics();
      setState((current) => ({
        ...current,
        aiCredits:
          metrics.totalNanoAiu === undefined || metrics.aiCreditsStatus === 'unavailable'
            ? undefined
            : metrics.totalNanoAiu / 1_000_000_000,
        aiCreditsStatus: metrics.aiCreditsStatus,
      }));
    } catch {
      // Usage metrics are supplemental; keep the last known value on failure.
    }
  }, []);

  const refreshContext = useCallback(async () => {
    const session = sessionRef.current;
    if (!session) return;

    try {
      const { contextInfo } = await session.getContextInfo();
      if (!contextInfo) return;

      setState((current) => ({
        ...current,
        context: {
          currentTokens: contextInfo.totalTokens,
          tokenLimit: contextInfo.limit,
        },
      }));
    } catch {
      // Context information is supplemental; keep the last known value on failure.
    }
  }, []);

  const clearConversation = useCallback(async () => {
    const session = sessionRef.current;
    const plutonSession = state.plutonSession;

    if (!session || !plutonSession) {
      throw new Error('Copilot session is not ready.');
    }

    if (state.isLoading) {
      throw new Error(
        'Wait for the current Copilot turn to finish before clearing.',
      );
    }

    const currentModel = session.getCurrentModel();
    const thinkingLevel = session.getThinkingLevel();
    const nextRuntime = await createCopilotSessionRuntime({
      cwd: plutonSession.cwd,
      modelId: currentModel.id,
      fusionTier: currentModel.fusionTier,
      onEvent: emitStartupEvent,
    });

    let updatedSession: PlutonSession;
    try {
      if (thinkingLevel) {
        await nextRuntime.session.setThinkingLevel(thinkingLevel);
      }

      updatedSession = await updateSession(plutonSession.id, {
        harnessSessionId: nextRuntime.sessionId,
        harnessMetadata: {
          ...plutonSession.harnessMetadata,
          copilot: {
            ...plutonSession.harnessMetadata?.copilot,
            selectedModelId: currentModel.id,
            fusionTier: currentModel.fusionTier,
            thinkingLevel,
            activeLogin: nextRuntime.accountLogin,
          },
        },
      });
    } catch (error) {
      try {
        await nextRuntime.session.dispose();
        await deleteCopilotSessionData(nextRuntime.sessionId);
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          'Failed to reset the Copilot conversation and clean up its new session.',
        );
      }

      throw error;
    }

    const previousSessionId = sessionIdRef.current;
    sessionRef.current = nextRuntime.session;
    sessionIdRef.current = nextRuntime.sessionId;
    setState((current) => ({
      ...current,
      messages: [],
      error: null,
      activity: null,
      resolvedTurnModel: undefined,
      isLoading: false,
      aiCredits: undefined,
      aiCreditsStatus: undefined,
      context: undefined,
      title: undefined,
      plutonSession: updatedSession,
    }));

    await session.dispose();
    await deleteCopilotSessionData(previousSessionId);
    await refreshUsage();
    await refreshContext();
  }, [
    refreshContext,
    refreshUsage,
    state.isLoading,
    state.plutonSession,
  ]);

  const handleCopilotSessionEvents = useCallback(
    (event: PlutonCopilotSessionEvent) => {
      if (event.type === 'assistant.turn_start' && !event.agentId) {
        turnStartedAtRef.current = Date.now();
      }

      if (event.type === 'session.idle') {
        void refreshUsage();
        void refreshContext();
      }

      const turnDurationMs =
        event.type === 'assistant.turn_end' && !event.agentId && turnStartedAtRef.current !== null
          ? Date.now() - turnStartedAtRef.current
          : undefined;

      if (event.type === 'assistant.turn_end' && !event.agentId) {
        turnStartedAtRef.current = null;
      }

      setState((current) => {
        let messages = current.messages;
        const assistantIndex = messages.findLastIndex(
          (message) => message.role === 'assistant',
        );

        switch (event.type) {
          case 'assistant.turn_start': {
            messages = messages.map((message, index) =>
              index === assistantIndex
                ? {
                    ...message,
                    status: 'streaming',
                    model: event.data.model ?? message.model,
                  }
                : message,
            );
            return {
              ...current,
              messages,
              isLoading: true,
              resolvedTurnModel:
                event.data.model ?? current.resolvedTurnModel,
            };
          }

          case 'assistant.intent': {
            return { ...current, activity: event.data.intent };
          }

          case 'assistant.reasoning_delta': {
            messages = messages.map((message, index) =>
              index === assistantIndex
                ? {
                    ...message,
                    reasoning:
                      (message.reasoning ?? '') + event.data.deltaContent,
                  }
                : message,
            );
            return { ...current, messages };
          }

          case 'assistant.reasoning': {
            messages = messages.map((message, index) =>
              index === assistantIndex
                ? { ...message, reasoning: event.data.content }
                : message,
            );
            return { ...current, messages };
          }

          case 'assistant.message_delta': {
            messages = messages.map((message, index) =>
              index === assistantIndex
                ? {
                    ...message,
                    sdkMessageId: event.data.messageId,
                    content: message.content + event.data.deltaContent,
                    status: 'streaming',
                  }
                : message,
            );
            return { ...current, messages };
          }

          case 'assistant.message': {
            messages = messages.map((message, index) =>
              index === assistantIndex
                ? {
                    ...message,
                    sdkMessageId: event.data.messageId,
                    content: event.data.content,
                    reasoning: event.data.reasoningText ?? message.reasoning,
                    model: event.data.model,
                  }
                : message,
            );
            return {
              ...current,
              messages,
              resolvedTurnModel: event.data.model ?? current.resolvedTurnModel,
            };
          }

          case 'assistant.turn_end': {
            messages = messages.map((message, index) =>
              index === assistantIndex
                ? {
                    ...message,
                    status: 'completed',
                    model: event.data.model ?? message.model,
                    durationMs: turnDurationMs,
                  }
                : message,
            );
            return {
              ...current,
              messages,
              activity: undefined,
              resolvedTurnModel: event.data.model ?? current.resolvedTurnModel,
            };
          }

          case 'tool.execution_start': {
            messages = messages.map((message, index) =>
              index === assistantIndex
                ? {
                    ...message,
                    tools: [
                      ...(message.tools ?? []),
                      {
                        id: event.data.toolCallId,
                        name: event.data.toolName,
                        arguments:
                          event.data.arguments &&
                          typeof event.data.arguments === 'object' &&
                          !Array.isArray(event.data.arguments)
                            ? event.data.arguments
                            : undefined,
                        status: 'running',
                      },
                    ],
                  }
                : message,
            );

            return {
              ...current,
              messages,
              activity: `Running ${event.data.toolName}...`,
            };
          }

          case 'tool.execution_progress': {
            messages = messages.map((message, index) =>
              index === assistantIndex
                ? {
                    ...message,
                    tools: (message.tools ?? []).map((tool) =>
                      tool.id === event.data.toolCallId
                        ? { ...tool, progress: event.data.progressMessage }
                        : tool,
                    ),
                  }
                : message,
            );

            return {
              ...current,
              messages,
              activity: event.data.progressMessage,
            };
          }

          case 'tool.shell_output': {
            messages = messages.map((message, index) =>
              index === assistantIndex
                ? {
                    ...message,
                    tools: (message.tools ?? []).map((tool) =>
                      tool.id === event.data.toolCallId
                        ? {
                            ...tool,
                            output: (tool.output ?? '') + event.data.text,
                          }
                        : tool,
                    ),
                  }
                : message,
            );

            return { ...current, messages, activity: 'Executing command...' };
          }

          case 'tool.execution_complete': {
            const finalOutput =
              event.data.result?.detailedContent ?? event.data.result?.content;

            messages = messages.map((message, index) =>
              index === assistantIndex
                ? {
                    ...message,
                    tools: (message.tools ?? []).map((tool) =>
                      tool.id === event.data.toolCallId
                        ? {
                            ...tool,
                            output: finalOutput ?? tool.output,
                            result: event.data.result,
                            error: event.data.error?.message,
                            status: event.data.success ? 'completed' : 'failed',
                          }
                        : tool,
                    ),
                  }
                : message,
            );

            return { ...current, messages, activity: undefined };
          }

          case 'assistant.usage': {
            return current;
          }

          case 'session.usage_info': {
            return {
              ...current,
              context: {
                currentTokens: event.data.currentTokens,
                tokenLimit: event.data.tokenLimit,
              },
            };
          }

          case 'session.context_changed': {
            return current;
          }

          case 'session.title_changed': {
            return { ...current, title: event.data.title };
          }

          case 'session.compaction_start': {
            return { ...current, activity: 'Compacting conversation...' };
          }

          case 'session.compaction_complete': {
            return { ...current, activity: undefined };
          }

          case 'session.idle': {
            return { ...current, isLoading: false, activity: undefined };
          }

          case 'session.model_change': {
            return {
              ...current,
              thinkingLevel: event.data.reasoningEffort ?? undefined,
            };
          }

          case 'session.auto_tier_switch_failed': {
            return {
              ...current,
              error: 'Automatic model tier switch failed.',
            };
          }

          case 'session.error': {
            return {
              ...current,
              isLoading: false,
              error: event.data.message,
              activity: undefined,
            };
          }

          default:
            return current;
        }
      });
    },
    [refreshContext, refreshUsage],
  );

  useEffect(() => {
    sessionRef.current = startup.runtime.session;
    modelCatalogRef.current = startup.catalog.models;
    const currentModel = startup.currentModel;
    setState((current) => ({
      ...current,
      messages: startup.messages,
      isLoading: false,
      isReady: true,
      error: null,
      activity: null,
      accountLogin: startup.runtime.accountLogin,
      selectedModel:
        currentModel.id === 'fusion'
          ? 'Copilot Fusion'
          : startup.catalog.models.find((model) => model.id === currentModel.id)
              ?.name ?? currentModel.id,
      selectedModelId: currentModel.id,
      resolvedTurnModel: undefined,
      fusionTier:
        currentModel.id === 'fusion' ? currentModel.fusionTier : undefined,
      thinkingLevel: startup.runtime.session.getThinkingLevel(),
      context: undefined,
      title: undefined,
      plutonSession: startup.plutonSession,
    }));
    void refreshUsage();
    void refreshContext();
    const unsubscribe = subscribeStartupEvents(handleCopilotSessionEvents);

    return () => {
      unsubscribe();
      sessionRef.current = null;
    };
  }, [handleCopilotSessionEvents, refreshContext, refreshUsage, startup]);


  const submitPrompt = useCallback(
    async (prompt: string) => {
      const session = sessionRef.current;
      if (!session || !state.isReady || state.isLoading || !prompt.trim()) {
        return;
      }

      const userMessage: PlutonCopilotChatMessage = {
        id: String(++messageIdRef.current),
        role: 'user',
        content: prompt,
        status: 'completed',
      };

      const assistantMessage: PlutonCopilotChatMessage = {
        id: String(++messageIdRef.current),
        role: 'assistant',
        content: '',
        status: 'streaming',
      };

      setState((current) => ({
        ...current,
        messages: [...current.messages, userMessage, assistantMessage],
        isLoading: true,
        error: null,
        activity: null,
      }));

      try {
        await session.prompt({ prompt });
      } catch (error) {
        setState((current) => ({
          ...current,
          messages: current.messages.map((message) =>
            message.id === assistantMessage.id
              ? { ...message, status: 'error' }
              : message,
          ),
          isLoading: false,
          error:
            error instanceof Error ? error.message : 'Failed to send prompt.',
        }));
      }
    },
    [state.isReady, state.isLoading],
  );

  const abort = useCallback(async () => {
    const session = sessionRef.current;
    if (!session || !state.isLoading) return;

    try {
      await session.abort();
    } catch (error) {
      setState((current) => ({
        ...current,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to abort Copilot session.',
      }));
    }
  }, [state.isLoading]);

  return {
    ...state,
    submitPrompt,
    abort,
    selectModel,
    renameSession,
    selectFusionTier,
    clearConversation,
  };
}
