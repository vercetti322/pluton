import { useRenderer } from '@opentui/react';
import { THEME, getSyntaxStyle } from '../../../../theme';

interface AssistantMessageProps {
  content: string;
  streaming?: boolean;
}

export function AssistantMessage({
  content,
  streaming = false,
}: Readonly<AssistantMessageProps>) {
  const renderer = useRenderer();

  return (
    <box width="100%" flexDirection="column" paddingX={5} gap={1}>
      <markdown
        width="100%"
        content={content}
        streaming={streaming}
        syntaxStyle={getSyntaxStyle(renderer)}
        fg={THEME.colors.foreground}
        conceal
      />
    </box>
  );
}
