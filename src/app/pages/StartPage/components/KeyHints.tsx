import { THEME } from '../../../../theme';

type KeyHintsProps = {
  hints: readonly string[];
};

export function KeyHints({ hints }: Readonly<KeyHintsProps>) {
  return (
    <box flexShrink={0}>
      <text fg={THEME.colors.mutedForeground}>
        {hints.join(' · ')}
      </text>
    </box>
  );
}
