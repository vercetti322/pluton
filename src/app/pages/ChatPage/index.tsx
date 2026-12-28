import { CopilotPrompt } from './components/CopilotPrompt';
import { UserMessage } from './components/UserMessage';
import { AssistantMessage } from './components/AssistantMessage';
import { ThinkingBlock } from './components/ThinkingBlock';
import { ShellExecutionBlock } from './components/ShellExecutionBlock';
import { ToolBlock } from './components/ToolBlock';
import { KeyHints } from '../../common/KeyHints';
import { InfoPanel } from '../../common/InfoPanel';
import PlutonLogo from '../../common/Logo';
import { useCopilotSession } from '../../hooks/useCopilotSession';

export function ChatPage() {
  const { messages, submitPrompt, isReady, isLoading, error } =
    useCopilotSession();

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
        verticalScrollbarOptions={{ visible: false }}
      >
        <box width="100%" flexDirection="column" gap={1} paddingTop={1}>
          {messages.map((message) =>
            message.role === 'user' ? (
              <UserMessage key={message.id} content={message.content} />
            ) : (
              <box key={message.id} width="100%" flexDirection="column" gap={1}>
                {message.reasoning && (
                  <ThinkingBlock content={message.reasoning} />
                )}
                {message.tools?.map((execution) =>
                  execution.name.toLowerCase() === 'bash' ||
                  execution.name.toLowerCase() === 'shell' ? (
                    <ShellExecutionBlock
                      key={execution.id}
                      execution={execution}
                    />
                  ) : (
                    <ToolBlock key={execution.id} execution={execution} />
                  ),
                )}
                {message.content && (
                  <AssistantMessage content={message.content} />
                )}
                {message.status === 'streaming' &&
                  !message.content &&
                  !message.reasoning &&
                  !message.tools?.length && (
                    <box paddingX={5}>
                      <text fg="#747986">Thinking...</text>
                    </box>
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
          disabled={!isReady || isLoading}
        />
      </box>

      <box
        paddingX={2}
        paddingBottom={1}
        flexDirection="row"
        justifyContent="space-between"
        flexShrink={0}
      >
        <KeyHints hints={['Ctrl + P for more commands']} />
        <InfoPanel />
      </box>
    </box>
  );
}
