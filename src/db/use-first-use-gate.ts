import { useEffect, useState } from 'react';

import { getProfile } from './repositories/profile-repository';
import { getSettings } from './repositories/settings-repository';
import { useDbContext } from './use-db-context';

export type FirstUseGate = 'loading' | 'needed' | 'done';

/**
 * First use is needed while there is no profile and "Skip for now" was never chosen.
 * Checked each time the component using it mounts.
 */
export function useFirstUseGate(): FirstUseGate {
  const { db } = useDbContext();
  const [gate, setGate] = useState<FirstUseGate>('loading');

  useEffect(() => {
    let active = true;
    (async () => {
      const [profile, settings] = await Promise.all([getProfile(db), getSettings(db)]);
      if (active) setGate(profile === null && settings.firstUseDismissedOn === null ? 'needed' : 'done');
    })().catch(() => {
      // If the check fails, do not trap the user on the first use screen.
      if (active) setGate('done');
    });
    return () => {
      active = false;
    };
  }, [db]);

  return gate;
}
