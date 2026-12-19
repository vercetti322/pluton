import { useEffect, useState } from 'react';
import { providerConfigured } from './config';

export function useProviderConfigured(): boolean | null {
  const [configured, setConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    providerConfigured()
      .then(setConfigured)
      .catch(() => setConfigured(false));
  }, []);

  return configured;
}
