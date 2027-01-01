import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { View } from "react-native";
import { Type } from "../ui/components";
import { colors as c, fonts as f } from "../ui/theme";

type DemoState = {
  premium: boolean;
  dailyUsed: number;
  ebooks: string[];
  paperOrders: string[];
};
type Demo = DemoState & {
  ready: boolean;
  setPremium: (value: boolean) => void;
  ask: () => boolean;
  resetDemo: () => void;
  buyBook: (id: string, format: "paper" | "ebook") => void;
};
const initial = (): DemoState => ({
  premium: false,
  dailyUsed: 0,
  ebooks: [],
  paperOrders: [],
});
const key = "hamiliya.prototype.session.v1";
const Context = createContext<Demo | null>(null);
export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(initial);
  const [ready, setReady] = useState(false);
  const current = useRef(state);
  const writable = useRef(false);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(key)
      .then((raw) => {
        let next = initial();
        if (raw) {
          const value = JSON.parse(raw);
          if (
            typeof value.premium !== "boolean" ||
            !Number.isSafeInteger(value.dailyUsed) ||
            value.dailyUsed < 0 ||
            !Array.isArray(value.ebooks) ||
            !value.ebooks.every((x: unknown) => typeof x === "string") ||
            !Array.isArray(value.paperOrders) ||
            !value.paperOrders.every((x: unknown) => typeof x === "string")
          )
            throw new Error("Invalid demo state");
          next = value;
        }
        if (!alive) return;
        current.current = next;
        writable.current = true;
        setState(next);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  const update = (next: DemoState) => {
    current.current = next;
    setState(next);
    if (writable.current)
      writes.current = writes.current
        .then(() => AsyncStorage.setItem(key, JSON.stringify(next)))
        .catch(() => {});
  };
  return (
    <Context.Provider
      value={{
        ...state,
        ready,
        setPremium: (premium) => {
          if (ready) update({ ...current.current, premium });
        },
        ask: () => {
          if (
            !ready ||
            current.current.dailyUsed >= (current.current.premium ? 35 : 1)
          )
            return false;
          update({
            ...current.current,
            dailyUsed: current.current.dailyUsed + 1,
          });
          return true;
        },
        resetDemo: () => {
          if (!ready) return;
          writable.current = true;
          update(initial());
        },
        buyBook: (id, format) => {
          if (!ready) return;
          const field = format === "ebook" ? "ebooks" : "paperOrders";
          update({
            ...current.current,
            [field]: [...new Set([...current.current[field], id])],
          });
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useDemo() {
  const value = useContext(Context);
  if (!value) throw new Error("DemoProvider missing");
  return value;
}
export function DemoNote({
  children = "Прототип · данные для показа",
}: {
  children?: string;
}) {
  return (
    <View
      style={{
        alignSelf: "flex-start",
        backgroundColor: c.sage,
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 6,
        marginBottom: 18,
      }}
    >
      <Type
        style={{
          color: c.green,
          fontFamily: f.medium,
          fontSize: 12,
          lineHeight: 19,
        }}
      >
        {children}
      </Type>
    </View>
  );
}
