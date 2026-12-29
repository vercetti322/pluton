import { CopilotPrompt } from './components/CopilotPrompt';
import { UserMessage } from './components/UserMessage';
import { AssistantMessage } from './components/AssistantMessage';
import { ThinkingBlock } from './components/ThinkingBlock';
import { KeyHints } from '../../common/KeyHints';
import { ToolExecution } from './components/ToolExecution';
import { InfoPanel } from '../../common/InfoPanel';
import PlutonLogo from '../../common/Logo';
import { useCopilotSession } from '../../hooks/useCopilotSession';
import type { CopilotReadyStartup } from '../../startup';

export function ChatPage({ startup }: { startup: CopilotReadyStartup }) {
  const {
    messages,
    submitPrompt,
    error,
    selectedModel,
    thinkingLevel,
    fusionTier,
    accountLogin,
    aiCredits,
    aiCreditsStatus,
    context,
  } = useCopilotSession(startup);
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
        width="100%"
        flexGrow={1}
        scrollY
        stickyScroll
        marginBottom={1}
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
                      <ToolExecution key={execution.id} execution={execution} />
                    ))}
                  </box>
                )}
                {message.content && (
                  <AssistantMessage
                    streaming={message.status === 'streaming'}
                    content={message.content}
                    durationMs={message.durationMs}
                    model={message.model}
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
        </box>
      </scrollbox>

      <box paddingRight={1} flexShrink={0}>
        <CopilotPrompt
          onSubmit={submitPrompt}
          selectedModel={selectedModel ?? '...'}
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
            'ctrl + p for commands',
            ...(aiCredits !== undefined
              ? [`AI credits: ${aiCreditsStatus === 'partial' ? '≥' : ''}${aiCredits.toFixed(3)}`]
              : []),
            ...(context && context.tokenLimit > 0
              ? [`Context: ${Math.round((context.currentTokens / context.tokenLimit) * 100)}% of ${Math.round(context.tokenLimit / 1000)}k`]
              : []),
          ]}
        />
        <InfoPanel />
      </box>
    </box>
  );
}
