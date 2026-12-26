import { THEME } from '../../../../theme';

export function KeyHints() {
  return (
    <box flexShrink={0}>
      <text fg={THEME.colors.mutedForeground}>
        enter confirm · ↑/↓ choose · type to filter
      </text>
    </box>
  );
}
