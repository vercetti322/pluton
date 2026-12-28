import { THEME } from '../../../../theme';

interface UserMessageProps {
  content: string;
}

export function UserMessage({ content }: Readonly<UserMessageProps>) {
  return (
    <box
      width="100%"
      flexDirection="row"
      backgroundColor={THEME.colors.background}
      paddingRight={2}
      paddingLeft={2}
    >
      <box
        flexGrow={1}
        minHeight={3}
        flexDirection="column"
        backgroundColor={THEME.colors.surface}
        border={['left']}
        borderColor={THEME.colors.primary}
        borderStyle="heavy"
        paddingX={2}
        paddingY={1}
      >
        <text fg={THEME.colors.foreground}>{content}</text>
      </box>
    </box>
  );
}
