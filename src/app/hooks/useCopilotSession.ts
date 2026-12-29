import {
  PlutonCopilotSessionEvent,
  PlutonCopilotChatMessage,
  PlutonCopilotModel,
  PlutonCopilotFusionTierId,
  PlutonCopilotThinkingLevel,
  PlutonCopilotSessionRuntime,
} from '../../adapters/copilot/types';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlutonCopilotSessionAdapter } from '../../adapters/copilot/adapter';
import {
  createCopilotSessionRuntime,
  getCopilotModelCatalog,
  resumeCopilotSessionRuntime,
} from '../../adapters/copilot/runtime';
import { PlutonSession } from '../../core/types';
import {
  createSession,
  getActiveSession,
  setActiveSession,
  updateSession,
} from '../../core/api';

import { SUPPORTED_HARNESSES } from '../../core/constants';

interface PlutonCopilotSessionState {
  messages: PlutonCopilotChatMessage[];
  isLoading: boolean;
  isReady: boolean;
  error: string | null;
  activity?: string | null;
  usage?: unknown;
  fusionTier?: PlutonCopilotFusionTierId;
  accountLogin?: string;
  selectedModel?: string;
  usageInfo?: unknown;
  context?: unknown;
  title?: string;
  thinkingLevel?: string;
  plutonSession: PlutonSession | null;
}

export function useCopilotSession() {
  const sessionRef = useRef<PlutonCopilotSessionAdapter | null>(null);
  const messageIdRef = useRef(0);
  const modelCatalogRef = useRef<PlutonCopilotModel[]>([]);

  const [state, setState] = useState<PlutonCopilotSessionState>({
    messages: [],
    isLoading: false,
    isReady: false,
    error: null,
    plutonSession: null,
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

  const handleCopilotSessionEvents = useCallback(
    (event: PlutonCopilotSessionEvent) => {
      setState((current) => {
        let messages = current.messages;
        const assistantIndex = messages.findLastIndex(
          (message) => message.role === 'assistant',
        );

        switch (event.type) {
          case 'assistant.turn_start': {
            messages = messages.map((message, index) =>
              index === assistantIndex
                ? { ...message, status: 'streaming' }
                : message,
            );
            return { ...current, messages, isLoading: true };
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
                    outputTokens: event.data.outputTokens,
                  }
                : message,
            );
            return { ...current, messages };
          }

          case 'assistant.turn_end': {
            messages = messages.map((message, index) =>
              index === assistantIndex
                ? { ...message, status: 'completed' }
                : message,
            );
            return { ...current, messages, activity: undefined };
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
            return { ...current, usage: event.data };
          }

          case 'session.usage_info': {
            return { ...current, usageInfo: event.data };
          }

          case 'session.context_changed': {
            return { ...current, context: event.data };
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
    [],
  );

  useEffect(() => {
    let mounted = true;
    let runtime: PlutonCopilotSessionRuntime | undefined;
    let disposed = false;

    const disposeRuntime = async () => {
      if (!runtime || disposed) return;

      disposed = true;
      await runtime.session.dispose();
    };

    const isUnmounted = async () => {
      if (mounted) return false;

      await disposeRuntime();
      return true;
    };

    const resumeRuntime = async (
      activeSession: PlutonSession,
      sessionId: string,
    ) => {
      const copilotMetadata = activeSession.harnessMetadata?.copilot;
      const resumedRuntime = await resumeCopilotSessionRuntime({
        sessionId,
        cwd: activeSession.cwd,
        modelId: copilotMetadata?.selectedModelId,
        fusionTier: copilotMetadata?.fusionTier as
          | PlutonCopilotFusionTierId
          | undefined,
        thinkingLevel: copilotMetadata?.thinkingLevel as
          | PlutonCopilotThinkingLevel
          | undefined,
        accountLogin: copilotMetadata?.activeLogin,
        onEvent: handleCopilotSessionEvents,
      });

      runtime = resumedRuntime;
      if (await isUnmounted()) return null;

      await setActiveSession(activeSession.id);
      if (await isUnmounted()) return null;

      return { runtime: resumedRuntime, plutonSession: activeSession };
    };

    const createRuntime = async (cwd: string) => {
      const createdRuntime = await createCopilotSessionRuntime({
        cwd,
        onEvent: handleCopilotSessionEvents,
      });

      runtime = createdRuntime;
      if (await isUnmounted()) return null;

      const currentModel = createdRuntime.session.getCurrentModel();
      const plutonSession = await createSession({
        cwd,
        harness: SUPPORTED_HARNESSES.find(
          (harness) => harness.id === 'github-copilot',
        )!,
        harnessSessionId: createdRuntime.sessionId,
        harnessMetadata: {
          copilot: {
            selectedModelId: currentModel.id,
            fusionTier: currentModel.fusionTier,
            thinkingLevel: createdRuntime.session.getThinkingLevel(),
            activeLogin: createdRuntime.accountLogin,
          },
        },
      });

      if (await isUnmounted()) return null;

      return { runtime: createdRuntime, plutonSession };
    };

    const init = (
      cwd: string,
      activeSession: Awaited<ReturnType<typeof getActiveSession>>,
    ) => {
      const sessionId = activeSession?.harnessSessionId;

      if (
        activeSession?.harness.id === 'github-copilot' &&
        sessionId &&
        activeSession.cwd === cwd
      ) {
        return resumeRuntime(activeSession, sessionId);
      }

      return createRuntime(cwd);
    };

    const setReadyState = (
      initializedRuntime: PlutonCopilotSessionRuntime,
      plutonSession: PlutonSession,
      currentModel: ReturnType<
        PlutonCopilotSessionAdapter['getCurrentModel']
      >,
      restoredMessages: PlutonCopilotChatMessage[],
    ) => {
      setState((current) => ({
        ...current,
        isReady: true,
        error: null,
        messages: restoredMessages,
        accountLogin: initializedRuntime.accountLogin,
        selectedModel:
          currentModel.id === 'fusion'
            ? 'Copilot Fusion'
            : (modelCatalogRef.current.find(
                (model) => model.id === currentModel.id,
              )?.name ?? currentModel.id),
        fusionTier:
          currentModel.id === 'fusion' ? currentModel.fusionTier : undefined,
        thinkingLevel: initializedRuntime.session.getThinkingLevel(),
        plutonSession,
      }));
    };

    const initialize = async () => {
      try {
        const cwd = process.cwd();
        const activeSession = await getActiveSession();
        const result = await init(cwd, activeSession);

        if (!result || (await isUnmounted())) return;

        const { runtime: initializedRuntime, plutonSession } = result;
        const currentModel = initializedRuntime.session.getCurrentModel();
        const restoredMessages = (
          await initializedRuntime.session.getMessages()
        ).map(
          (message): PlutonCopilotChatMessage => ({
            ...message,
            status: 'completed',
          }),
        );

        if (await isUnmounted()) return;

        const catalog = await getCopilotModelCatalog();
        if (await isUnmounted()) return;

        modelCatalogRef.current = catalog.models;
        sessionRef.current = initializedRuntime.session;

        setReadyState(
          initializedRuntime,
          plutonSession,
          currentModel,
          restoredMessages,
        );
      } catch (error) {
        await disposeRuntime();
        if (!mounted) return;

        setState((current) => ({
          ...current,
          error:
            error instanceof Error
              ? error.message
              : 'Failed to initialize Copilot session.',
          isReady: false,
        }));
      }
    };

    void initialize();

    return () => {
      mounted = false;
      void disposeRuntime();
      sessionRef.current = null;
    };
  }, [handleCopilotSessionEvents]);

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
    selectFusionTier,
  };
}
