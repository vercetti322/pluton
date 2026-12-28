import { CopilotPrompt } from './components/CopilotPrompt';
import { KeyHints } from '../StartPage/components/KeyHints';
import { InfoPanel } from '../StartPage/components/InfoPanel';
import PlutonLogo from '../../common/Logo';

export function ChatPage() {
  return (
    <box width="100%" height="100%" flexDirection="column">
      <box
        flexDirection="row"
        justifyContent="center"
        width="100%"
        marginTop={4}
        paddingTop={1}
      >
        <PlutonLogo />
      </box>
      <box flexGrow={1} />

      <box paddingRight={1}>
        <CopilotPrompt onSubmit={() => {}} />
      </box>

      <box
        paddingX={2}
        paddingBottom={1}
        flexDirection="row"
        justifyContent="space-between"
      >
        <KeyHints hints={['Ctrl + P for more commands']} />
        <InfoPanel />
      </box>
    </box>
  );
}
