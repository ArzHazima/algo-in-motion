import { useSyncExternalStore } from 'react';

const query = '(max-width: 600px)';

/** מסך טלפון: הגרף מסתובב לאורך כדי שהתוויות יישארו קריאות */
export function useNarrow(): boolean {
  return useSyncExternalStore(
    (notify) => {
      const media = matchMedia(query);
      media.addEventListener('change', notify);
      return () => media.removeEventListener('change', notify);
    },
    () => matchMedia(query).matches,
  );
}
