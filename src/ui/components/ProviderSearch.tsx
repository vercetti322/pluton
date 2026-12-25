import { THEME } from '../../ui/theme';

export function ProviderSearch({ filter }: Readonly<{ filter: string }>) {
  return (
    <box flexDirection="row" gap={1} flexShrink={0}>
      <text fg={THEME.colors.accent}>›</text>
      <text fg={filter ? THEME.colors.text : THEME.colors.muted}>
        {filter || 'Find your provider'}
      </text>
    </box>
  );
}
