import { GitHubCopilotAuthFlow } from './GitHubCopilotAuthFlow';
import { PlutonHarness } from '../../../../core/types';

type HarnessAuthFlowProps = Readonly<{
  harness: PlutonHarness;
  onConfigured: () => void;
}>;

export function HarnessAuthFlow({
  harness,
  onConfigured,
}: HarnessAuthFlowProps) {
  if (harness.id === 'github-copilot') {
    return (
      <GitHubCopilotAuthFlow provider={harness} onConfigured={onConfigured} />
    );
  }

  return (
    <text paddingLeft={2}>
      Authentication for {harness.name} is not implemented yet.
    </text>
  );
}
