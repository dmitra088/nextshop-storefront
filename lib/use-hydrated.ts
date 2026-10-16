import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False in the server HTML, true once React has hydrated. The sign-in forms submit through JavaScript (Better Auth runs
 * from the browser), so they keep their submit buttons disabled until then: a submit before hydration would otherwise be
 * a native form post carrying the password.
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
