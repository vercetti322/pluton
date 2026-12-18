import { useEffect, useState } from 'react';
import { PlutonScreens, PlutonScreen } from './types';
import { providerConfigured } from './config';

export function useTypeWriter(text: string, speedMs = 50, startDelayMs = 10) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    setCount(0);
    if (text.length === 0) return;

    let shown = 0;
    let interval: ReturnType<typeof setInterval> | undefined;

    const start = setTimeout(() => {
      interval = setInterval(() => {
        shown += 1;
        setCount(shown);
        if (shown >= text.length) clearInterval(interval);
      }, speedMs);
    }, startDelayMs);

    return () => {
      clearTimeout(start);
      if (interval) clearInterval(interval);
    };
  }, [text, speedMs, startDelayMs]);

  return text.slice(0, count);
}

export function useIntialScreen() {
  const [screen, setScreen] = useState<PlutonScreen | null>(null);

  useEffect(() => {
    providerConfigured()
      .then((configured) => {
        // swap the first branch for your post-setup screen once it exists
        setScreen(configured ? PlutonScreens.chat : PlutonScreens.start);
      })
      .catch(() => {
        setScreen(PlutonScreens.start); // failed read: fall back to setup
      });
  }, []);

  return [screen, setScreen] as const;
}
