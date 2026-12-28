import { useEffect, useRef, useState } from 'react';
import type { PlutonHarness } from '../../../../core/types';
import {
  beginCopilotAuthentication,
  advanceCopilotAuthentication,
  cancelCopilotAuthentication,
} from '../../../../adapters/copilot/auth';
import { fetchCopilotClient } from '../../../../adapters/copilot/runtime';
import { THEME } from '../../../../theme';
import { openExternalUrl } from '../../../hooks/openExternalUrl';
import { DeviceCode } from './DeviceCode';

type Client = Awaited<ReturnType<typeof fetchCopilotClient>>;
type AuthStep = Awaited<ReturnType<typeof advanceCopilotAuthentication>>;

type GithubCopilotAuthFlowProps = Readonly<{
  harness: PlutonHarness;
  onConfigured: () => void;
}>;

function delay(ms: number, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve(false);
      return;
    }

    const timeout = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve(true);
    }, ms);

    const onAbort = () => {
      clearTimeout(timeout);
      resolve(false);
    };

    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export function GitHubCopilotAuthFlow({
  harness,
  onConfigured,
}: GithubCopilotAuthFlowProps) {
  const [deviceCode, setDeviceCode] = useState<string>();
  const [verificationUri, setVerificationUri] = useState<string>();
  const [status, setStatus] = useState('Connecting...');
  const [error, setError] = useState<string>();
  const [needsConsent, setNeedsConsent] = useState(false);

  const clientRef = useRef<Client | undefined>(undefined);
  const flowIdRef = useRef<string | undefined>(undefined);
  const handleStepRef = useRef<((step: AuthStep) => Promise<void>) | undefined>(
    undefined,
  );
  const submittingRef = useRef(false);

  const submitConsent = async (answer: string) => {
    const client = clientRef.current;
    const flowId = flowIdRef.current;
    const handleStep = handleStepRef.current;

    if (!client || !flowId || !handleStep || submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setNeedsConsent(false);

    try {
      const step = await advanceCopilotAuthentication(client, {
        flowId,
        allowPlaintext: answer.trim().toLowerCase() === 'yes',
      });

      if (flowIdRef.current === flowId) {
        await handleStep(step);
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Authentication failed.',
      );
    } finally {
      submittingRef.current = false;
    }
  };

  useEffect(() => {
    const controller = new AbortController();

    let active = true;
    let completed = false;
    let client: Client | undefined;
    let flowId: string | undefined;

    let currentCode: string | undefined;
    let codeExpiresAt = 0;

    const cancel = () => {
      if (!client || !flowId || completed) return;

      void cancelCopilotAuthentication(client, flowId).catch(() => {});
    };

    const handleStep = async (initialStep: AuthStep) => {
      let step = initialStep;

      while (active && !controller.signal.aborted) {
        switch (step.kind) {
          case 'device-code': {
            if (currentCode !== step.userCode) {
              currentCode = step.userCode;
              codeExpiresAt = Date.now() + step.expiresIn * 1000;
            }

            setDeviceCode(step.userCode);
            setVerificationUri(step.verificationUri);
            setStatus('Waiting for GitHub authorization...');

            const remaining = codeExpiresAt - Date.now();

            if (remaining <= 0) {
              throw new Error('GitHub device code expired.');
            }

            const continued = await delay(
              Math.min(step.interval * 1000, remaining),
              controller.signal,
            );

            if (!continued) return;

            if (Date.now() >= codeExpiresAt) {
              throw new Error('GitHub device code expired.');
            }

            step = await advanceCopilotAuthentication(client!, {
              flowId: flowId!,
            });

            break;
          }

          case 'open-url': {
            setVerificationUri(step.url);
            setStatus('Opening GitHub authorization...');

            try {
              await openExternalUrl(step.url);
            } catch {
              // Keep the URL visible so the user can open it manually.
            }

            step = await advanceCopilotAuthentication(client!, {
              flowId: flowId!,
            });

            break;
          }

          case 'plaintext-consent-required': {
            setNeedsConsent(true);
            setStatus('Credential storage permission required.');
            return;
          }

          case 'completed': {
            completed = true;
            setDeviceCode(undefined);
            setVerificationUri(undefined);
            setStatus(`Signed in as ${step.account.login}.`);

            if (active) onConfigured();
            return;
          }

          case 'failed': {
            completed = true;
            throw new Error(step.message);
          }
        }
      }
    };

    handleStepRef.current = handleStep;

    const authenticate = async () => {
      try {
        client = await fetchCopilotClient();

        if (!active) return;
        clientRef.current = client;

        setStatus('Starting GitHub authentication...');

        const flow = await beginCopilotAuthentication(client, {
          kind: 'gitHub',
          method: 'device-code',
        });

        flowId = flow.flowId;
        flowIdRef.current = flowId;

        if (!active) {
          cancel();
          return;
        }

        const step = await advanceCopilotAuthentication(client, {
          flowId,
        });

        await handleStep(step);
      } catch (cause) {
        if (!active) return;

        cancel();

        setError(
          cause instanceof Error ? cause.message : 'Authentication failed.',
        );
        setStatus('Authentication failed.');
      }
    };

    void authenticate();

    return () => {
      active = false;
      controller.abort();
      cancel();

      clientRef.current = undefined;
      flowIdRef.current = undefined;
      handleStepRef.current = undefined;
    };
  }, [onConfigured]);

  const openVerificationUri = async () => {
    if (!verificationUri) return;

    try {
      await openExternalUrl(verificationUri);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to open verification URL.',
      );
    }
  };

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

      {needsConsent && (
        <box flexDirection="column" gap={1}>
          <text>Allow plaintext credential storage? Type yes or no.</text>
          <input
            focused
            placeholder="yes / no"
            onSubmit={(value) => void submitConsent(value)}
          />
        </box>
      )}

      <text fg={THEME.colors.mutedForeground}>{status}</text>

      {error && <text fg={THEME.colors.error}>Error: {error}</text>}
    </box>
  );
}
