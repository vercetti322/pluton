import type { PlutonProvider } from '../../../../sdk/auth/types';
import { GitHubCopilotAuthFlow } from './GitHubCopilotAuthFlow';

export function ProviderAuthFlow({
  provider,
  onConfigured,
}: Readonly<{
  provider: PlutonProvider;
  onConfigured: () => void;
}>) {
  if (provider.id === 'github-copilot') {
    return (
      <GitHubCopilotAuthFlow provider={provider} onConfigured={onConfigured} />
    );
  }

  return (
    <text paddingLeft={2}>
      Authentication for {provider.name} is not implemented yet.
    </text>
  );
}
