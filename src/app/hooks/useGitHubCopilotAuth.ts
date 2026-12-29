import { useEffect, useState } from 'react';
import {
  advanceCopilotAuthentication,
  beginCopilotAuthentication,
  cancelCopilotAuthentication,
  setAuthenticatedAccountId,
} from '../../adapters/copilot/auth';
import { fetchCopilotClient } from '../../adapters/copilot/runtime';
import { openExternalUrl } from './openExternalUrl';

type Client = Awaited<ReturnType<typeof fetchCopilotClient>>;
type AuthStep = Awaited<ReturnType<typeof advanceCopilotAuthentication>>;

type UseGitHubCopilotAuthOptions = {
  onConfigured: () => void;
};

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

export function useGitHubCopilotAuth({
  onConfigured,
}: UseGitHubCopilotAuthOptions) {
  const [deviceCode, setDeviceCode] = useState<string>();
  const [verificationUri, setVerificationUri] = useState<string>();
  const [status, setStatus] = useState('Connecting...');
  const [error, setError] = useState<string>();

  useEffect(() => {
    const controller = new AbortController();

    let active = true;
    let completed = false;
    let client: Client | undefined;
    let flowId: string | undefined;

    let currentCode: string | undefined;
    let codeExpiresAt = 0;
    let cancelPromise: Promise<void> | undefined;

    // make cancel idempotent, preventing parallel calls to cancel
    const cancel = (): Promise<void> => {
      if (!client || !flowId || completed) return Promise.resolve();
      if (cancelPromise !== undefined) return cancelPromise;

      completed = true;
      cancelPromise = cancelCopilotAuthentication(client, flowId).catch(
        () => {},
      );

      return cancelPromise;
    };

    const advance = () =>
      advanceCopilotAuthentication(client!, { flowId: flowId! });

    const handleDeviceCode = async (
      step: Extract<AuthStep, { kind: 'device-code' }>,
    ): Promise<AuthStep | undefined> => {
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

      if (!continued) return undefined;

      if (Date.now() >= codeExpiresAt) {
        throw new Error('GitHub device code expired.');
      }

      return advance();
    };

    const handleOpenUrl = async (
      step: Extract<AuthStep, { kind: 'open-url' }>,
    ): Promise<AuthStep> => {
      setVerificationUri(step.url);
      setStatus('Opening GitHub authorization...');

      try {
        await openExternalUrl(step.url);
      } catch {
        // Keep the URL visible so the user can open it manually.
      }

      return advance();
    };

    const handleStep = async (initialStep: AuthStep): Promise<void> => {
      let step: AuthStep | undefined = initialStep;

      while (active && !controller.signal.aborted && step) {
        switch (step.kind) {
          case 'device-code':
            step = await handleDeviceCode(step);
            break;

          case 'open-url':
            step = await handleOpenUrl(step);
            break;

          case 'plaintext-consent-required':
            await cancel();
            throw new Error(
              'Secure credential storage is unavailable. Configure an OS credential store and try again.',
            );

          case 'completed':
            completed = true;
            setDeviceCode(undefined);
            setVerificationUri(undefined);
            setStatus(`Signed in as ${step.account.login}.`);
            setAuthenticatedAccountId(step.account.accountId);

            if (active) onConfigured();
            return;

          case 'failed':
            completed = true;
            throw new Error(step.message);
        }
      }
    };

    const authenticate = async () => {
      try {
        client = await fetchCopilotClient();
        if (!active) return;

        setStatus('Starting GitHub authentication...');
        const flow = await beginCopilotAuthentication(client, {
          kind: 'gitHub',
          method: 'device-code',
        });

        flowId = flow.flowId;
        if (!active) {
          await cancel();
          return;
        }

        const step = await advanceCopilotAuthentication(client, {
          flowId,
        });

        await handleStep(step);
      } catch (cause) {
        if (!active) return;
        await cancel();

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
      void cancel();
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

  return {
    deviceCode,
    verificationUri,
    status,
    error,
    openVerificationUri,
  };
}
