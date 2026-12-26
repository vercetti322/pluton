import { THEME } from '../../../../theme';

export function DeviceCode({ code }: Readonly<{ code: string }>) {
  const groups = code.split('-');

  return (
    <box flexDirection="row" alignItems="center" gap={1}>
      {groups.map((group, groupIndex) => (
        <box
          key={groupIndex}
          flexDirection="row"
          alignItems="center"
          gap={1}
        >
          {groupIndex > 0 && <text fg={THEME.colors.mutedForeground}>-</text>}
          {group.split('').map((character, characterIndex) => {
            return (
              <box
                key={`${groupIndex}-${characterIndex}`}
                width={5}
                height={3}
                border
                borderStyle="rounded"
                borderColor={THEME.colors.primary}
                alignItems="center"
                justifyContent="center"
              >
                <text fg={THEME.colors.foreground}>
                  <strong>{character}</strong>
                </text>
              </box>
            );
          })}
        </box>
      ))}
    </box>
  );
}
