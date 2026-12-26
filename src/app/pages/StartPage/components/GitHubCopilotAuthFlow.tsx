import { useEffect, useRef, useState } from 'react';
import type {
  PlutonAuthCallbacks,
  PlutonAuthPrompt,
  PlutonDeviceCodeEvent,
  PlutonProvider,
} from '../../../../sdk/auth/types';
import { loginProvider } from '../../../../sdk/auth/api';
import { THEME } from '../../../../theme';
import { openExternalUrl } from '../../../utils/openExternalUrl';
import { DeviceCode } from './DeviceCode';

type PendingPrompt = {
  resolve: (value: string) => void;
  reject: (reason?: unknown) => void;
};

export function GitHubCopilotAuthFlow({
  provider,
  onConfigured,
}: Readonly<{
  provider: PlutonProvider;
  onConfigured: () => void;
}>) {
  const [authPrompt, setAuthPrompt] = useState<PlutonAuthPrompt>();
  const [deviceCode, setDeviceCode] = useState<PlutonDeviceCodeEvent>();
  const [status, setStatus] = useState('Press Enter to continue...');
  const [error, setError] = useState<string>();
  const pendingPromptRef = useRef<PendingPrompt | undefined>(undefined);

  // does not change its value between renders or cause a
  // render when the value is changed
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    const abortController = new AbortController();

    const callbacks: PlutonAuthCallbacks = {
      prompt: (authPrompt) =>
        new Promise<string>((resolve, reject) => {
          pendingPromptRef.current = { resolve, reject };
          setAuthPrompt(authPrompt);
        }),
      notify: (event) => {
        if (!mountedRef.current) return;

        switch (event.type) {
          case 'device_code':
            setDeviceCode(event);
            setStatus('Waiting for device activation...');
            break;
          case 'progress':
          case 'info':
            setStatus(event.message);
            break;
          case 'auth_url':
            setStatus(`Open ${event.url}`);
            break;
        }
      },
    };

    void loginProvider(provider, 'oauth', callbacks, {
      signal: abortController.signal,
    })
      .then(() => {
        if (mountedRef.current) {
          onConfigured();
        }
      })
      .catch((cause: unknown) => {
        if (mountedRef.current) {
          setError(
            cause instanceof Error ? cause.message : 'GitHub login failed',
          );
        }
      });

    return () => {
      mountedRef.current = false;
      abortController.abort();
      pendingPromptRef.current?.reject(new Error('Login cancelled'));
      pendingPromptRef.current = undefined;
    };
  }, [onConfigured, provider.id]);

  const submitPrompt = (value: string) => {
    const pendingPrompt = pendingPromptRef.current;
    if (!pendingPrompt) return;

    pendingPrompt.resolve(value);
    pendingPromptRef.current = undefined;
    setAuthPrompt(undefined);
  };

  const openVerificationUri = async () => {
    if (!deviceCode) return;

    try {
      await openExternalUrl(deviceCode.verificationUri);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? `Unable to open verification URL: ${cause.message}`
          : 'Unable to open verification URL',
      );
    }
  };

  return (
    <box flexDirection="column" paddingLeft={2} gap={1}>
      {authPrompt && (
        <box flexDirection="column" gap={1}>
          <text fg={THEME.colors.foreground}>{authPrompt.message}</text>
          <input
            focused
            placeholder={
              'placeholder' in authPrompt ? authPrompt.placeholder : undefined
            }
            onSubmit={submitPrompt}
          />
        </box>
      )}

      {deviceCode && (
        <box flexDirection="column" gap={1}>
          <text fg={THEME.colors.foreground}>Enter this code at:</text>
          <box
            width="100%"
            onMouseDown={openVerificationUri}
          >
            <text fg={THEME.colors.accent}>
              <a href={deviceCode.verificationUri}>
                {deviceCode.verificationUri}
              </a>
            </text>
          </box>
          <text fg={THEME.colors.mutedForeground}>
            Click the URL to open it in your browser.
          </text>
          <DeviceCode code={deviceCode.userCode} />
        </box>
      )}

      <text fg={THEME.colors.mutedForeground}>{status}</text>
      {error && <text fg={THEME.colors.error}>Error: {error}</text>}
    </box>
  );
}
