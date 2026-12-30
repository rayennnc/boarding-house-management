import { useSyncExternalStore } from 'react';

// nothing to subscribe to: only the server and browser answers differ
const noUpdates = () => () => {};

/** false in the server's HTML, true once React has taken over the page. a form keeps its button disabled until then, or a submit would skip its JavaScript */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noUpdates,
    () => true,
    () => false,
  );
}
