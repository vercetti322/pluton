import { THEME } from '../../ui/theme';

export function KeyHints() {
  return (
    <box flexShrink={0}>
      <text fg={THEME.colors.muted}>
        enter confirm · ↑/↓ choose · type to filter
      </text>
    </box>
  );
}
