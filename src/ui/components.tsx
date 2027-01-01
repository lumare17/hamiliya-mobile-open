import { useState, type ReactNode } from "react";
import {
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
  type StyleProp,
  type TextStyle,
  type TextProps,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import Svg, { Path, Circle, Rect } from "react-native-svg";
import Animated, { cubicBezier, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { colors as c, fonts as f } from "./theme";
import { useAppState } from "../state";
import { media, type Material } from "../content/catalog";

export type IconName =
  | "home"
  | "book"
  | "grid"
  | "user"
  | "arrow"
  | "back"
  | "close"
  | "search"
  | "bookmark"
  | "bell"
  | "send"
  | "check"
  | "chevron"
  | "spark"
  | "external"
  | "heart"
  | "lock"
  | "music"
  | "play"
  | "pause"
  | "moon";
export function Icon({
  name,
  size = 22,
  color = c.ink,
  filled = false,
}: {
  name: IconName;
  size?: number;
  color?: string;
  filled?: boolean;
}) {
  const paths: Partial<Record<IconName, string>> = {
    home: "m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z",
    book: "M12 5C8 2 3 4 3 4v16s5-2 9 1c4-3 9-1 9-1V4s-5-2-9 1Zm0 0v16",
    user: "M4 21c0-5 3-7 8-7s8 2 8 7M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    arrow: "M5 12h14m-6-6 6 6-6 6",
    back: "M19 12H5m6-6-6 6 6 6",
    close: "m6 6 12 12M6 18 18 6",
    search: "m16 16 5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    bookmark: "M6 3h12v18l-6-4-6 4Z",
    bell: "M18 8a6 6 0 0 0-12 0c0 8-3 8-3 9h18c0-1-3-1-3-9M10 21h4",
    send: "m4 11 16-7-7 16-2-7-7-2Zm7 2 9-9",
    check: "m5 12 4 4L19 6",
    chevron: "m9 5 7 7-7 7",
    spark: "m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8Z",
    external: "M14 3h7v7m0-7L10 14M10 4H4v16h16v-6",
    lock: "M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5Zm7 5v2",
    play: "m8 4 13 8-13 8Z",
    pause: "M8 4v16M16 4v16",
    moon: "M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Z",
    music:
      "M9 18V5l12-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3Zm12-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3Z",
    heart:
      "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z",
  };
  return (
    <Svg
      accessible={false}
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === "grid" ? (
        <>
          <Rect x={3} y={3} width={7} height={7} rx={1.5} />
          <Rect x={14} y={3} width={7} height={7} rx={1.5} />
          <Rect x={3} y={14} width={7} height={7} rx={1.5} />
          <Rect x={14} y={14} width={7} height={7} rx={1.5} />
        </>
      ) : (
        <Path
          d={paths[name]}
          fill={
            filled && (name === "bookmark" || name === "heart") ? color : "none"
          }
        />
      )}
    </Svg>
  );
}
export function Type({
  children,
  style,
  display = false,
  ...props
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
  display?: boolean;
  numberOfLines?: number;
  accessibilityRole?: "header" | "text";
  selectable?: boolean;
  onLayout?: TextProps["onLayout"];
}) {
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: display ? f.display : f.body,
          color: c.ink,
          fontSize: display ? 30 : 17,
          lineHeight: display ? 38 : 27,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Tap({
  children,
  onPress,
  label,
  style,
  disabled = false,
  selected,
  testID,
}: {
  children: ReactNode;
  onPress?: () => void;
  label?: string;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  selected?: boolean;
  testID?: string;
}) {
  const [pressed, setPressed] = useState(false);
  const [keyboardPressed, setKeyboardPressed] = useState(false);
  const reduced = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-pressed={selected}
      accessibilityState={{
        disabled,
        ...(selected === undefined ? {} : { selected }),
      }}
      testID={testID}
      disabled={disabled}
      onPress={onPress}
      onPressIn={(event) => {
        setKeyboardPressed(Platform.OS === "web" && "key" in event.nativeEvent);
        setPressed(true);
      }}
      onPressOut={() => setPressed(false)}
      hitSlop={2}
      pressRetentionOffset={16}
      style={style}
    >
      <Animated.View
        style={{
          opacity: disabled ? 0.45 : pressed ? 0.76 : 1,
          transform: [
            { scale: pressed && !reduced && !keyboardPressed ? 0.975 : 1 },
          ],
          transitionProperty: "transform",
          transitionDuration: "120ms",
          transitionTimingFunction: cubicBezier(0.23, 1, 0.32, 1),
        }}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}
export function IconButton({
  name,
  onPress,
  label,
  filled = false,
  color,
  plain = false,
  disabled = false,
}: {
  name: IconName;
  onPress: () => void;
  label: string;
  filled?: boolean;
  color?: string;
  plain?: boolean;
  disabled?: boolean;
}) {
  return (
    <Tap label={label} disabled={disabled} onPress={onPress}>
      <View style={[s.iconButton, plain && { backgroundColor: "transparent" }]}>
        <Icon name={name} filled={filled} color={color} />
      </View>
    </Tap>
  );
}
export function Button({
  children,
  onPress,
  secondary = false,
  icon = "arrow",
  disabled = false,
}: {
  children: string;
  onPress: () => void;
  secondary?: boolean;
  icon?: IconName;
  disabled?: boolean;
}) {
  return (
    <Tap onPress={onPress} label={children} disabled={disabled}>
      <View
        style={[
          s.button,
          secondary && {
            backgroundColor: "transparent",
            borderWidth: 1,
            borderColor: c.line,
          },
        ]}
      >
        <Type
          style={{
            flex: 1,
            minWidth: 0,
            fontFamily: f.bold,
            color: secondary ? c.ink : c.white,
          }}
        >
          {children}
        </Type>
        <Icon name={icon} size={20} color={secondary ? c.ink : c.white} />
      </View>
    </Tap>
  );
}
export function Page({
  children,
  title,
  subtitle,
  right,
  back = false,
  scroll = true,
  onBack,
  home = false,
}: {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  back?: boolean;
  scroll?: boolean;
  onBack?: () => void;
  home?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const header = (
    <View
      testID="page-header"
      style={[
        !home && s.container,
        s.top,
        { paddingTop: Math.max(insets.top, 18) },
      ]}
    >
      {back || !home ? (
        <IconButton
          name="back"
          label="Назад"
          onPress={
            onBack ??
            (() => (router.canGoBack() ? router.back() : router.replace("/")))
          }
          plain
        />
      ) : (
        <View testID="home-brand" style={s.brand}>
          <Image
            source={media.symbol}
            style={{ width: 42, height: 42 }}
            contentFit="contain"
          />
          <Type style={s.wordmark}>HAMILIYA</Type>
        </View>
      )}
      {right ?? (
        <IconButton
          name="bell"
          label="Новости Хамилии"
          onPress={() => router.push("/updates")}
          plain
        />
      )}
    </View>
  );
  const body = (
    <>
      {home && header}
      {title && (
        <View style={s.pageTitle}>
          <Type
            display
            accessibilityRole="header"
            style={{ fontSize: 31, lineHeight: 40, letterSpacing: -0.7 }}
          >
            {title}
          </Type>
          {subtitle && (
            <Type style={{ color: c.muted, marginTop: 7 }}>{subtitle}</Type>
          )}
        </View>
      )}
      {children}
      <View style={{ height: 32 }} />
    </>
  );
  return (
    <View style={s.page}>
      {!home && header}
      {scroll ? (
        <ScrollView
          testID="page-scroll"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          // RN Web treats programmatic focus scrolling as a drag and blurs inputs.
          keyboardDismissMode={Platform.OS === "web" ? "none" : "on-drag"}
          contentContainerStyle={s.container}
        >
          {body}
        </ScrollView>
      ) : (
        <View style={[s.container, { flex: 1 }]}>{body}</View>
      )}
    </View>
  );
}
export function Section({
  title,
  action,
  onPress,
  children,
}: {
  title: string;
  action?: string;
  onPress?: () => void;
  children: ReactNode;
}) {
  return (
    <View style={{ marginTop: 30 }}>
      <View style={s.sectionHead}>
        <Type
          display
          accessibilityRole="header"
          style={{ fontSize: 24, lineHeight: 32, flex: 1, letterSpacing: -0.4 }}
        >
          {title}
        </Type>
        {action && (
          <Tap onPress={onPress} label={`${action}: ${title}`}>
            <View style={s.textAction}>
              <Type
                style={{ fontSize: 15, fontFamily: f.medium, color: c.green }}
              >
                {action}
              </Type>
              <Icon name="arrow" size={17} />
            </View>
          </Tap>
        )}
      </View>
      {children}
    </View>
  );
}
export function Eyebrow({
  children,
  color = c.muted,
}: {
  children: string;
  color?: string;
}) {
  return (
    <Type
      style={{
        fontSize: 12,
        lineHeight: 19,
        letterSpacing: 0.8,
        fontFamily: f.bold,
        color,
      }}
    >
      {children}
    </Type>
  );
}
export function MaterialRow({ item }: { item: Material }) {
  const { saved, toggleSaved, ready } = useAppState();
  return (
    <View style={s.materialRow}>
      <Tap
        onPress={() =>
          router.push({ pathname: "/material/[id]", params: { id: item.id } })
        }
        label={`Открыть: ${item.title}`}
        style={{ flex: 1 }}
      >
        <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
          <View
            style={{
              width: 68,
              height: 80,
              borderRadius: 10,
              backgroundColor: item.color,
              overflow: "hidden",
            }}
          >
            <Image
              source={item.image}
              contentFit={item.kind === "Книги" ? "contain" : "cover"}
              style={{ width: "100%", height: "100%" }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Eyebrow>{item.kind.toUpperCase()}</Eyebrow>
            <Type
              style={{
                fontFamily: f.bold,
                fontSize: 16,
                lineHeight: 23,
                marginVertical: 5,
              }}
            >
              {item.title}
            </Type>
            <Type style={{ fontSize: 13, lineHeight: 20, color: c.muted }}>
              {item.access === "free"
                ? "Читать"
                : item.kind === "Книги"
                  ? "О книге"
                  : "Обучение"}
            </Type>
          </View>
        </View>
      </Tap>
      <IconButton
        disabled={!ready}
        name="bookmark"
        filled={saved.includes(item.id)}
        label={
          saved.includes(item.id)
            ? `Убрать из сохранённого: ${item.title}`
            : `Сохранить: ${item.title}`
        }
        onPress={() => toggleSaved(item.id)}
        plain
      />
    </View>
  );
}
export function BookCard({ item }: { item: Material }) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min((width - 62) / 2, 200);
  return (
    <Tap
      onPress={() =>
        router.push({ pathname: "/material/[id]", params: { id: item.id } })
      }
      label={`Открыть карточку книги ${item.title}`}
      style={{ width: cardWidth }}
    >
      <View style={[s.bookArt, { backgroundColor: item.color }]}>
        <Image
          source={item.image}
          contentFit="contain"
          style={{ height: 157, width: 112 }}
        />
      </View>
      <Type
        style={{
          fontFamily: f.bold,
          marginTop: 12,
          fontSize: 16,
          lineHeight: 23,
        }}
      >
        {item.title}
      </Type>
      <Type
        style={{ color: c.muted, fontSize: 13, lineHeight: 20, marginTop: 3 }}
      >
        Ирина Чикунова
      </Type>
    </Tap>
  );
}
export function Empty({
  title,
  text,
  action,
  onPress,
}: {
  title: string;
  text: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View style={{ paddingVertical: 36, alignItems: "center", gap: 16 }}>
      <Image
        source={media.symbol}
        style={{ width: 68, height: 68, opacity: 0.45 }}
        contentFit="contain"
      />
      <Type display style={{ textAlign: "center", fontSize: 29 }}>
        {title}
      </Type>
      <Type style={{ textAlign: "center", color: c.muted, maxWidth: 300 }}>
        {text}
      </Type>
      {action && (
        <Button secondary onPress={onPress!}>
          {action}
        </Button>
      )}
    </View>
  );
}
export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: c.paper },
  container: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    paddingHorizontal: 20,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 12 },
  wordmark: {
    fontFamily: f.medium,
    fontSize: 22,
    letterSpacing: 3,
    lineHeight: 32,
  },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#ECEDE5",
    alignItems: "center",
    justifyContent: "center",
  },
  pageTitle: { marginTop: 5, marginBottom: 26 },
  button: {
    minHeight: 54,
    backgroundColor: c.green,
    borderRadius: 15,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 20,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 18,
  },
  textAction: {
    flexDirection: "row",
    gap: 7,
    alignItems: "center",
    minHeight: 48,
  },
  materialRow: {
    borderBottomWidth: 1,
    borderColor: c.line,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  bookArt: {
    height: 202,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
