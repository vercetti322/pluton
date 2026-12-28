import { useCallback, useState } from 'react';
import { CopilotPrompt } from './components/CopilotPrompt';
import { UserMessage } from './components/UserMessage';
import { AssistantMessage } from './components/AssistantMessage';
import { KeyHints } from '../../common/KeyHints';
import { InfoPanel } from '../../common/InfoPanel';
import PlutonLogo from '../../common/Logo';

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
}

const ASSISTANT_PLACEHOLDER =
  'This is a placeholder response. Copilot is not connected yet.';

export function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const handlePromptSubmit = useCallback((prompt: string) => {
    setMessages((currentMessages) => {
      const messageId = currentMessages.length;

      return [
        ...currentMessages,
        { id: messageId, role: 'user', content: prompt },
        {
          id: messageId + 1,
          role: 'assistant',
          content: ASSISTANT_PLACEHOLDER,
        },
      ];
    });
  }, []);

  return (
    <box width="100%" height="100%" flexDirection="column">
      <box
        flexDirection="row"
        justifyContent="center"
        width="100%"
        marginTop={4}
        paddingTop={1}
      >
        <PlutonLogo />
      </box>

      <scrollbox
        width="100%"
        flexGrow={1}
        scrollY
        verticalScrollbarOptions={{ visible: false }}
      >
        <box width="100%" flexDirection="column" gap={1} paddingTop={1}>
          {messages.map((message) =>
            message.role === 'user' ? (
              <UserMessage
                key={message.id}
                content={message.content}
              />
            ) : (
              <AssistantMessage
                key={message.id}
                content={message.content}
              />
            ),
          )}
        </box>
      </scrollbox>

      <box paddingRight={1}>
        <CopilotPrompt onSubmit={handlePromptSubmit} />
      </box>

      <box
        paddingX={2}
        paddingBottom={1}
        flexDirection="row"
        justifyContent="space-between"
      >
        <KeyHints hints={['Ctrl + P for more commands']} />
        <InfoPanel />
      </box>
    </box>
  );
}
