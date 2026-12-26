import { execFile } from 'node:child_process';

type PlatformOpener = {
  command: string;
  args: (url: string) => string[];
};

const PLATFORM_OPENERS: Partial<Record<NodeJS.Platform, PlatformOpener>> = {
  darwin: {
    command: 'open',
    args: (url) => [url],
  },
  linux: {
    command: 'xdg-open',
    args: (url) => [url],
  },
  win32: {
    command: 'rundll32.exe',
    args: (url) => ['url.dll,FileProtocolHandler', url],
  },
};

export function openExternalUrl(url: string): Promise<void> {
  const opener = PLATFORM_OPENERS[process.platform];
  if (!opener) {
    return Promise.reject(
      new Error(`Unsupported platform: ${process.platform}`),
    );
  }

  return new Promise((resolve, reject) => {
    execFile(opener.command, opener.args(url), (cause) => {
      if (cause) {
        reject(cause);
        return;
      }

      resolve();
    });
  });
}
