import { THEME } from '../../../../theme';
import { PLUTON_SLASH_COMMANDS } from '../../../../core/handler';

export const SLASH_COMMANDS = PLUTON_SLASH_COMMANDS;

type SlashCommandMenuProps = {
  commands: readonly (typeof SLASH_COMMANDS)[number][];
  selectedIndex: number;
};

export function SlashCommandMenu({
  commands,
  selectedIndex,
}: Readonly<SlashCommandMenuProps>) {
  return (
    <box
      width="100%"
      flexDirection="column"
      backgroundColor={THEME.colors.surface}
    >
      {commands.length > 0 ? (
        <box flexDirection="column">
          {commands.map(({ command, description }, index) => (
            <box
              key={command}
              width="100%"
              flexDirection="row"
              gap={4}
              border={['left']}
              borderColor={
                index === selectedIndex
                  ? THEME.colors.primary
                  : THEME.colors.mutedForeground
              }
              borderStyle="heavy"
              paddingLeft={2}
              paddingRight={1}
              backgroundColor={
                index === selectedIndex
                  ? THEME.colors.selectedBackground
                  : THEME.colors.surface
              }
            >
              <box width={12} flexShrink={0}>
                <text fg={THEME.colors.foreground}>{command}</text>
              </box>
              <text fg={THEME.colors.mutedForeground}>{description}</text>
            </box>
          ))}
        </box>
      ) : (
        <text fg={THEME.colors.mutedForeground}>No matching commands</text>
      )}
    </box>
  );
}
