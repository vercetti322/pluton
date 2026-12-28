import { useCallback, useState } from 'react';
import { CopilotPrompt } from './components/CopilotPrompt';
import { UserMessage } from './components/UserMessage';
import { AssistantMessage } from './components/AssistantMessage';
import { KeyHints } from '../../common/KeyHints';
import { InfoPanel } from '../../common/InfoPanel';
import PlutonLogo from '../../common/Logo';
import { createCopilotSessionRuntime } from '../../../adapters/copilot/runtime';

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
}

const ASSISTANT_PLACEHOLDER =
  'This is a placeholder response. Copilot is not connected yet.';

const runtime = await createCopilotSessionRuntime({
  cwd: process.cwd(),
});

export function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const handlePromptSubmit = useCallback(async (prompt: string) => {
    const userMessageId = Date.now();
    const assistantMessageId = userMessageId + 1;

    setMessages((messages) => [
      ...messages,
      { id: userMessageId, role: 'user', content: prompt },
      { id: assistantMessageId, role: 'assistant', content: '' },
    ]);

    await runtime.session.prompt({
      prompt,
      onDelta: (delta) => {
        setMessages((messages) =>
          messages.map((message) =>
            message.id === assistantMessageId
              ? { ...message, content: message.content + delta }
              : message,
          ),
        );
      },
    });
  }, []);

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
              <AssistantMessage key={message.id} content={message.content} />
            ),
          )}
        </box>
      </scrollbox>

      <box paddingRight={1} flexShrink={0}>
        <CopilotPrompt onSubmit={handlePromptSubmit} />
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
