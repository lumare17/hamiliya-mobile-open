import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createProfileRepository, type Profile } from "./domain/profile";

type State = {
  profile: Profile | null;
  ready: boolean;
  failed: boolean;
  save: (input: Profile) => Promise<void>;
  clear: () => Promise<void>;
  retry: () => void;
};
const Context = createContext<State | null>(null);
export function ProfileProvider({ children }: { children: ReactNode }) {
  const repository = useRef(createProfileRepository(AsyncStorage));
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    const repo = repository.current;
    void repo
      .load()
      .then((value) => {
        if (alive) {
          setProfile(value);
          setFailed(false);
        }
      })
      .catch(() => {
        if (alive) setFailed(true);
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [attempt]);
  return (
    <Context.Provider
      value={{
        profile,
        ready,
        failed,
        save: async (input) => {
          const saved = await repository.current.save(input);
          setProfile(saved);
          setFailed(false);
        },
        clear: async () => {
          await repository.current.clear();
          setProfile(null);
          setFailed(false);
          setReady(true);
        },
        retry: () => {
          repository.current = createProfileRepository(AsyncStorage);
          setReady(false);
          setFailed(false);
          setAttempt((n) => n + 1);
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useProfile() {
  const value = useContext(Context);
  if (!value) throw new Error("ProfileProvider missing");
  return value;
}
