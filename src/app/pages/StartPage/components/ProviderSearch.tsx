import { THEME } from '../../../../theme';

export function ProviderSearch({ filter }: Readonly<{ filter: string }>) {
  return (
    <box
      flexDirection="row"
      gap={1}
      flexShrink={0}
      paddingLeft={2}
    >
      <text fg={THEME.colors.accent}>›</text>
      <text
        fg={filter ? THEME.colors.foreground : THEME.colors.mutedForeground}
      >
        {filter || 'Find your provider'}
      </text>
    </box>
  );
}
