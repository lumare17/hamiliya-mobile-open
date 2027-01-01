import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { useFocusEffect } from "expo-router";

type LeaveGuard = (navigate: () => void) => void;
const NavigationShell = createContext({
  request: (navigate: () => void) => navigate(),
  register:
    (_guard: LeaveGuard): (() => void) =>
    () => {},
});

/** The focused editor owns the guard; hidden stack screens cannot block a tab. */
export function NavigationShellProvider({ children }: { children: ReactNode }) {
  const activeGuard = useRef<LeaveGuard | null>(null);
  const register = useCallback((guard: LeaveGuard) => {
    activeGuard.current = guard;
    return () => {
      if (activeGuard.current === guard) activeGuard.current = null;
    };
  }, []);
  const request = useCallback((navigate: () => void) => {
    if (activeGuard.current) activeGuard.current(navigate);
    else navigate();
  }, []);
  const value = useMemo(() => ({ request, register }), [request, register]);
  return (
    <NavigationShell.Provider value={value}>
      {children}
    </NavigationShell.Provider>
  );
}

export const useShellNavigation = () => useContext(NavigationShell).request;

export function useNavigationLeaveGuard(guard: LeaveGuard) {
  const { register } = useContext(NavigationShell);
  const latest = useRef(guard);
  latest.current = guard;
  useFocusEffect(
    useCallback(
      () => register((navigate) => latest.current(navigate)),
      [register],
    ),
  );
}
