import { useRef, useState } from 'react';
import type { ScrollBoxRenderable } from '@opentui/core';
import { useRenderer } from '@opentui/react';
import { listSessions } from '../../../core/api';
import { CopilotPrompt } from './components/CopilotPrompt';
import { UserMessage } from './components/UserMessage';
import { AssistantMessage } from './components/AssistantMessage';
import { ThinkingBlock } from './components/ThinkingBlock';
import { ModelPicker } from './components/ModelPicker';
import { SessionPicker } from './components/SessionPicker';
import { KeyHints } from '../../common/KeyHints';
import { ToolExecution } from './components/ToolExecution';
import { InfoPanel } from '../../common/InfoPanel';
import PlutonLogo from '../../common/Logo';
import { useCopilotSession } from '../../hooks/useCopilotSession';
import {
  initializeStartup,
  type CopilotReadyStartup,
  type CopilotStartup,
} from '../../startup';
import { PlutonSlashCommandHandler } from '../../../core/handler';

export function ChatPage({
  startup,
  terminalWidth,
  onStartupChanged,
}: Readonly<{
  startup: CopilotReadyStartup;
  terminalWidth: number;
  onStartupChanged: (startup: CopilotStartup) => void;
}>) {
  const transcriptRef = useRef<ScrollBoxRenderable>(null);
  const renderer = useRenderer();
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [sessionPickerOpen, setSessionPickerOpen] = useState(false);
  const [pickerModels, setPickerModels] = useState<
    { id: string; name: string }[]
  >([]);
  const [pickerSessions, setPickerSessions] = useState<
    Awaited<ReturnType<typeof listSessions>>
  >([]);
  const [slashResponse, setSlashResponse] = useState<{
    content: string;
    isError: boolean;
  } | null>(null);
  const {
    messages,
    resolvedTurnModel,
    submitPrompt,
    error,
    selectedModel,
    selectedModelId,
    isLoading,
    thinkingLevel,
    fusionTier,
    accountLogin,
    aiCredits,
    aiCreditsStatus,
    context,
    selectModel,
    renameSession,
    clearConversation,
  } = useCopilotSession(startup);

  const handleSubmit = (value: string) => {
    if (value.startsWith('/')) {
      const handler = new PlutonSlashCommandHandler(startup.catalog, {
        clearConversation,
        selectModel,
        renameSession,
        listSessions,
        exit: () => renderer.destroy(),
      });

      void handler
        .handle(value)
        .then((result) => {
          switch (result.type) {
            case 'models':
              setSlashResponse(null);
              setPickerModels(result.models);
              setModelPickerOpen(true);
              break;
            case 'sessions':
              setSlashResponse(null);
              setPickerSessions(result.sessions);
              setSessionPickerOpen(true);
              break;
            case 'model-selected':
              setSlashResponse({
                content: `Selected model: ${result.modelId}`,
                isError: false,
              });
              break;
            case 'session-renamed':
              setSlashResponse({
                content: `Session name changed to ${result.name}`,
                isError: false,
              });
              break;
            case 'cleared':
            case 'exited':
              setSlashResponse(null);
              break;
          }
        })
        .catch((error: unknown) => {
          setSlashResponse({
            content:
              error instanceof Error ? error.message : 'Slash command failed.',
            isError: true,
          });
        });
      return;
    }

    setSlashResponse(null);
    transcriptRef.current?.scrollTo(Infinity);
    void submitPrompt(value);
  };

  const handleModelSelect = async (modelId: string) => {
    await selectModel(modelId);
    setModelPickerOpen(false);
  };

  const handleSessionSelect = async (sessionId: string) => {
    if (isLoading) {
      throw new Error('Wait for the current Copilot turn to finish first.');
    }

    if (sessionId === startup.plutonSession.id) {
      setSessionPickerOpen(false);
      return;
    }

    const nextStartup = await initializeStartup({ sessionId });
    if (
      !nextStartup.runtime ||
      !nextStartup.plutonSession ||
      !nextStartup.currentModel
    ) {
      throw new Error(nextStartup.error ?? 'Failed to initialize session.');
    }

    try {
      await startup.runtime.session.dispose();
    } catch (error) {
      await nextStartup.runtime.session.dispose();
      throw error;
    }

    onStartupChanged(nextStartup);
    setSessionPickerOpen(false);
  };

  return (
    <box width="100%" height="100%" flexDirection="column">
      {messages.length === 0 && (
        <box
          flexDirection="row"
          justifyContent="center"
          width="100%"
          paddingTop={2}
          flexShrink={0}
        >
          <PlutonLogo />
        </box>
      )}

      <scrollbox
        ref={transcriptRef}
        width="100%"
        flexGrow={1}
        flexBasis={0}
        minHeight={0}
        scrollY
        stickyScroll
        stickyStart="bottom"
        marginBottom={2}
        verticalScrollbarOptions={{ visible: false }}
      >
        <box width="100%" flexDirection="column" gap={1} paddingTop={1}>
          {messages.map((message) =>
            message.role === 'user' ? (
              <UserMessage key={message.id} content={message.content} />
            ) : (
              <box key={message.id} width="100%" flexDirection="column" gap={1}>
                {message.reasoning && (
                  <ThinkingBlock
                    content={message.reasoning}
                    streaming={message.status === 'streaming'}
                  />
                )}
                {!!message.tools?.length && (
                  <box width="100%" flexDirection="column" gap={1}>
                    {message.tools.map((execution) => (
                      <ToolExecution
                        key={execution.id}
                        execution={execution}
                        terminalWidth={terminalWidth}
                      />
                    ))}
                  </box>
                )}
                {message.content && (
                  <AssistantMessage
                    streaming={message.status === 'streaming'}
                    content={message.content}
                  />
                )}
              </box>
            ),
          )}
          {error && (
            <box paddingX={5}>
              <text fg="#F87171">{error}</text>
            </box>
          )}
          {slashResponse && (
            <box paddingX={5}>
              <text fg={slashResponse.isError ? '#F87171' : '#9CA3AF'}>
                {slashResponse.content}
              </text>
            </box>
          )}
        </box>
      </scrollbox>

      <box paddingRight={1} flexShrink={0}>
        <CopilotPrompt
          onSubmit={handleSubmit}
          onSlashMenuOpenChange={setSlashMenuOpen}
          selectedModel={selectedModel ?? '...'}
          activeTurnModel={resolvedTurnModel}
          thinkingLevel={thinkingLevel}
          fusionTier={
            selectedModel === 'Copilot Fusion' ? fusionTier : undefined
          }
          accountLogin={accountLogin}
        />
      </box>

      <box
        paddingX={2}
        paddingBottom={1}
        flexDirection="row"
        justifyContent="space-between"
        flexShrink={0}
      >
        <KeyHints
          hints={[
            slashMenuOpen
              ? '↑↓ navigate · Enter select · Esc dismiss'
              : 'ctrl + p for commands',
            ...(aiCredits !== undefined
              ? [
                  `${aiCreditsStatus === 'partial' ? '≥' : ''}${aiCredits.toFixed(1)} credits`,
                ]
              : []),
            ...(context && context.tokenLimit > 0
              ? [
                  `${Math.round((context.currentTokens / context.tokenLimit) * 100)}% (${Math.round(context.tokenLimit / 1000)}k)`,
                ]
              : []),
          ]}
        />
        <InfoPanel />
      </box>

      {modelPickerOpen && (
        <ModelPicker
          models={pickerModels}
          selectedModelId={selectedModelId}
          onSelect={handleModelSelect}
          onClose={() => setModelPickerOpen(false)}
        />
      )}
      {sessionPickerOpen && (
        <SessionPicker
          sessions={pickerSessions}
          activeSessionId={startup.plutonSession.id}
          onSelect={handleSessionSelect}
          onClose={() => setSessionPickerOpen(false)}
        />
      )}
    </box>
  );
}
