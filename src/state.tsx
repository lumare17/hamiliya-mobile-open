import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import { Platform } from "react-native";
import * as Haptics from "expo-haptics";
import {
  createPreferencesPersistence,
  defaultPreferences,
  type Preferences as Saved,
} from "./domain/preferences";
type State = Saved & {
  neuroMode: "Знания" | "Мой гардероб" | "Коллекция HAMILIYA";
  setNeuroMode: (mode: State["neuroMode"]) => void;
  ready: boolean;
  storageError: boolean;
  toggleSaved: (id: string) => void;
  setHaptics: (on: boolean) => void;
  clear: () => Promise<boolean>;
  feedback: () => void;
};
const Context = createContext<State | null>(null);
const key = "hamiliya.mobile.preferences.v1";
export function AppState({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Saved>(defaultPreferences);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  // Session scope lives above navigation so a symbol deep link cannot switch sources.
  const [neuroMode, setNeuroMode] = useState<State["neuroMode"]>("Знания");
  const current = useRef(data);
  const persistence = useRef<ReturnType<
    typeof createPreferencesPersistence
  > | null>(null);
  if (!persistence.current)
    persistence.current = createPreferencesPersistence(AsyncStorage, key);
  useEffect(() => {
    let alive = true;
    void persistence.current!.load().then(({ value, failed }) => {
      if (!alive) return;
      current.current = value;
      setData(value);
      setStorageError(failed);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  const change = (next: Saved) => {
    if (!ready || !persistence.current!.canEdit()) return;
    current.current = next;
    setData(next);
    void persistence
      .current!.save(next)
      .then((saved) => setStorageError(!saved));
  };
  const feedback = () => {
    if (current.current.haptics && Platform.OS !== "web")
      void Haptics.selectionAsync().catch(() => {});
  };
  return (
    <Context.Provider
      value={{
        ...data,
        ready,
        storageError,
        neuroMode,
        setNeuroMode,
        feedback,
        toggleSaved: (id) => {
          if (!ready || !persistence.current!.canEdit()) return;
          feedback();
          const old = current.current;
          change({
            ...old,
            saved: old.saved.includes(id)
              ? old.saved.filter((v) => v !== id)
              : [...old.saved, id],
          });
        },
        setHaptics: (haptics) => change({ ...current.current, haptics }),
        clear: async () => {
          if (!ready || !persistence.current!.canEdit()) return false;
          const cleared = await persistence.current!.clear();
          if (cleared) {
            const empty = defaultPreferences();
            current.current = empty;
            setData(empty);
          }
          setStorageError(!cleared);
          return cleared;
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useAppState() {
  const value = useContext(Context);
  if (!value) throw new Error("AppState missing");
  return value;
}
