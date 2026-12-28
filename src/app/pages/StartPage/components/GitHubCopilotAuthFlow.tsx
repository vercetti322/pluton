import type { PlutonHarness } from '../../../../core/types';
import { THEME } from '../../../../theme';
import { useGitHubCopilotAuth } from '../../../hooks/useGitHubCopilotAuth';
import { DeviceCode } from './DeviceCode';

type GithubCopilotAuthFlowProps = Readonly<{
  harness: PlutonHarness;
  onConfigured: () => void;
}>;

export function GitHubCopilotAuthFlow({
  harness,
  onConfigured,
}: GithubCopilotAuthFlowProps) {
  const {
    deviceCode,
    verificationUri,
    status,
    error,
    openVerificationUri,
  } = useGitHubCopilotAuth({ onConfigured });

  return (
    <box flexDirection="column" paddingLeft={2} gap={1}>
      <text fg={THEME.colors.foreground}>Sign in to {harness.name}</text>

      {verificationUri && (
        <box flexDirection="column" gap={1}>
          <box onMouseDown={openVerificationUri}>
            <text fg={THEME.colors.accent}>
              <a href={verificationUri}>{verificationUri}</a>
            </text>
          </box>

          {deviceCode && <DeviceCode code={deviceCode} />}
        </box>
      )}

      <text fg={THEME.colors.mutedForeground}>{status}</text>

      {error && <text fg={THEME.colors.error}>Error: {error}</text>}
    </box>
  );
}
