import { THEME } from '../../../../theme';

interface AssistantMessageProps {
  content: string;
}

export function AssistantMessage({ content }: Readonly<AssistantMessageProps>) {
  return (
    <box width="100%" flexDirection="row" paddingX={5}>
      <text fg={THEME.colors.foreground}>{content}</text>
    </box>
  );
}
