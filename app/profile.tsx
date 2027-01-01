import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
} from "react-native";
import { router } from "expo-router";
import { Button, Icon, Page, Tap, Type } from "../src/ui/components";
import { colors as c, fonts as f } from "../src/ui/theme";
import {
  profileInterests,
  validateProfile,
  type ProfileInterest,
} from "../src/domain/profile";
import { useProfile } from "../src/profile";

type Field = "name" | "city" | "interests";
const validationField = (message: string): Field | undefined =>
  message.startsWith("Имя")
    ? "name"
    : message.startsWith("Название города")
      ? "city"
      : message.startsWith("Выберите интересы")
        ? "interests"
        : undefined;

function FieldError({ message }: { message?: string }) {
  return message ? (
    <View accessibilityRole="alert">
      <Type style={s.fieldError}>{message}</Type>
    </View>
  ) : null;
}

export default function EditProfile() {
  const account = useProfile();
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [interests, setInterests] = useState<ProfileInterest[]>([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [saveError, setSaveError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const nameInput = useRef<TextInputInstance | null>(null);
  const cityInput = useRef<TextInputInstance | null>(null);
  const busy = useRef(false);
  useEffect(() => {
    if (!account.ready || account.failed) return;
    setName(account.profile?.name ?? "");
    setCity(account.profile?.city ?? "");
    setInterests(account.profile?.interests ?? []);
  }, [account.ready, account.failed, account.profile]);

  const focusField = (field: Field) => {
    if (field === "name") nameInput.current?.focus();
    if (field === "city") cityInput.current?.focus();
  };
  const save = async () => {
    if (busy.current || !account.ready || account.failed) return;
    setErrors({});
    setSaveError("");
    try {
      validateProfile({ name, city, interests });
    } catch (reason) {
      if (reason instanceof Error) {
        const field = validationField(reason.message);
        if (field) {
          setErrors({ [field]: reason.message });
          // Let the error layout and the current press/scroll responder finish.
          requestAnimationFrame(() => focusField(field));
        } else setSaveError(reason.message);
      }
      return;
    }
    busy.current = true;
    setSaving(true);
    try {
      await account.save({ name, city, interests });
      if (router.canGoBack()) router.back();
      else router.replace("/me");
    } catch {
      setSaveError(
        "Не удалось сохранить профиль. Ваши изменения остались в форме. Попробуйте ещё раз.",
      );
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };
  const remove = async () => {
    if (busy.current || !account.ready) return;
    busy.current = true;
    setSaving(true);
    setDeleteError("");
    try {
      await account.clear();
      router.replace("/me");
    } catch {
      setDeleteError("Не удалось удалить профиль. Попробуйте ещё раз.");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };
  return (
    <Page back title={account.profile ? "Данные профиля" : "Создать профиль"}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={s.localNote}>
          <Icon name="user" size={20} color={c.green} />
          <View style={{ flex: 1 }}>
            <Type style={s.localTitle}>На этом устройстве</Type>
            <Type style={s.note}>
              Имя, город и интересы сохраняются здесь. Это локальный профиль;
              пароль и регистрация не нужны.
            </Type>
          </View>
        </View>
        {!account.ready ? (
          <View style={s.loading}>
            <ActivityIndicator
              accessibilityLabel="Загружаем профиль"
              color={c.green}
            />
            <Type style={s.note}>Загружаем профиль…</Type>
          </View>
        ) : account.failed ? (
          <View accessibilityRole="alert" style={s.group}>
            <Type style={s.groupTitle}>Не удалось прочитать профиль</Type>
            <Type style={s.note}>Сохранённые данные не изменены.</Type>
            <View style={{ marginTop: 18 }}>
              <Button
                secondary
                disabled={saving}
                onPress={() => {
                  if (!busy.current) {
                    setConfirmDelete(false);
                    setDeleteError("");
                    setSaveError("");
                    account.retry();
                  }
                }}
              >
                Попробовать ещё раз
              </Button>
            </View>
          </View>
        ) : (
          <>
            <View style={s.group}>
              <Type accessibilityRole="header" style={s.groupTitle}>
                Личные данные
              </Type>
              <View style={s.field}>
                <Type style={s.label}>Как вас зовут</Type>
                <TextInput
                  ref={nameInput}
                  accessibilityLabel="Имя"
                  accessibilityHint={errors.name || "От 2 до 70 символов"}
                  autoComplete="name"
                  textContentType="name"
                  autoCapitalize="words"
                  value={name}
                  onChangeText={(value) => {
                    setName(value);
                    setErrors((old) => ({ ...old, name: "" }));
                    setSaveError("");
                  }}
                  onSubmitEditing={() => cityInput.current?.focus()}
                  submitBehavior="submit"
                  maxLength={70}
                  editable={!saving}
                  placeholder="Ваше имя"
                  placeholderTextColor={c.muted}
                  style={[s.input, !!errors.name && s.invalidInput]}
                  returnKeyType="next"
                />
                <FieldError message={errors.name} />
              </View>
              <View style={s.field}>
                <View style={s.labelRow}>
                  <Type style={s.label}>Город</Type>
                  <Type style={s.optional}>Необязательно</Type>
                </View>
                <TextInput
                  ref={cityInput}
                  accessibilityLabel="Город"
                  accessibilityHint={errors.city || "Необязательное поле"}
                  autoComplete="off"
                  textContentType="addressCity"
                  autoCapitalize="words"
                  value={city}
                  onChangeText={(value) => {
                    setCity(value);
                    setErrors((old) => ({ ...old, city: "" }));
                    setSaveError("");
                  }}
                  onSubmitEditing={() => void save()}
                  returnKeyType="done"
                  submitBehavior="blurAndSubmit"
                  maxLength={80}
                  editable={!saving}
                  placeholder="Ваш город"
                  placeholderTextColor={c.muted}
                  style={[s.input, !!errors.city && s.invalidInput]}
                />
                <FieldError message={errors.city} />
              </View>
            </View>
            <View style={s.group}>
              <Type accessibilityRole="header" style={s.groupTitle}>
                Что вам интересно
              </Type>
              <Type style={[s.note, { marginTop: 5, marginBottom: 16 }]}>
                Можно выбрать несколько тем или оставить без выбора.
              </Type>
              <View style={s.interests}>
                {profileInterests.map((item) => {
                  const selected = interests.includes(item);
                  return (
                    <Tap
                      key={item}
                      label={`Интерес: ${item}`}
                      selected={selected}
                      disabled={saving}
                      onPress={() => {
                        setInterests((old) =>
                          old.includes(item)
                            ? old.filter((x) => x !== item)
                            : [...old, item],
                        );
                        setErrors((old) => ({ ...old, interests: "" }));
                        setSaveError("");
                      }}
                    >
                      <View style={[s.chip, selected && s.active]}>
                        {selected && (
                          <Icon name="check" size={16} color={c.white} />
                        )}
                        <Type
                          style={[s.chipText, selected && { color: c.white }]}
                        >
                          {item}
                        </Type>
                      </View>
                    </Tap>
                  );
                })}
              </View>
              <FieldError message={errors.interests} />
            </View>
            <View style={s.saveArea}>
              {!!saveError && (
                <View accessibilityRole="alert" style={s.saveNotice}>
                  <Type style={s.fieldError}>{saveError}</Type>
                </View>
              )}
              <Button disabled={saving} onPress={() => void save()}>
                {saving ? "Сохраняем…" : "Сохранить профиль"}
              </Button>
            </View>
          </>
        )}
        {(account.profile || account.failed) && (
          <View style={s.remove}>
            {confirmDelete ? (
              <View style={s.deleteGroup}>
                <Type style={s.groupTitle}>Удалить профиль с устройства?</Type>
                <Type style={[s.note, { marginTop: 7, marginBottom: 18 }]}>
                  Имя, город и интересы будут удалены. Сохранённые материалы,
                  музыка и учебные заметки останутся.
                </Type>
                {!!deleteError && <FieldError message={deleteError} />}
                <View style={{ gap: 10 }}>
                  <Button
                    secondary
                    disabled={saving || !account.ready}
                    onPress={() => void remove()}
                  >
                    {saving ? "Удаляем…" : "Удалить профиль"}
                  </Button>
                  <Button
                    secondary
                    disabled={saving}
                    onPress={() => {
                      setConfirmDelete(false);
                      setDeleteError("");
                    }}
                  >
                    Отмена
                  </Button>
                </View>
              </View>
            ) : (
              <Tap
                label="Удалить профиль с устройства"
                disabled={saving || !account.ready}
                onPress={() => {
                  setConfirmDelete(true);
                  setDeleteError("");
                }}
              >
                <View style={s.removeTarget}>
                  <Type style={s.removeText}>Удалить профиль с устройства</Type>
                </View>
              </Tap>
            )}
          </View>
        )}
      </KeyboardAvoidingView>
    </Page>
  );
}
const s = StyleSheet.create({
  localNote: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: c.sage,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
  },
  localTitle: {
    fontSize: 14,
    lineHeight: 22,
    fontFamily: f.bold,
    color: c.green,
  },
  note: { color: c.muted, fontSize: 14, lineHeight: 22, marginTop: 3 },
  loading: { paddingVertical: 30, alignItems: "center", gap: 10 },
  group: {
    backgroundColor: c.white,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
  },
  groupTitle: { fontFamily: f.bold, fontSize: 18, lineHeight: 26 },
  field: { marginTop: 20 },
  labelRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    columnGap: 8,
  },
  label: {
    fontFamily: f.medium,
    fontSize: 15,
    lineHeight: 24,
    marginBottom: 8,
  },
  optional: { fontSize: 12, lineHeight: 20, color: c.muted, marginBottom: 8 },
  input: {
    backgroundColor: c.paper,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 10,
    minHeight: 54,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: c.ink,
    fontFamily: f.body,
    fontSize: 16,
  },
  invalidInput: { borderColor: "#943B36" },
  interests: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 46,
    borderRadius: 10,
    backgroundColor: c.sage,
  },
  chipText: { fontSize: 14, lineHeight: 22, color: c.ink },
  active: { backgroundColor: c.green },
  fieldError: { color: "#943B36", fontSize: 14, lineHeight: 22, marginTop: 7 },
  saveArea: { marginTop: 5 },
  saveNotice: { marginBottom: 14 },
  remove: { marginTop: 30 },
  deleteGroup: {
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 16,
    padding: 18,
    backgroundColor: c.white,
  },
  removeTarget: { minHeight: 48, justifyContent: "center" },
  removeText: {
    fontSize: 14,
    lineHeight: 22,
    color: c.muted,
    textDecorationLine: "underline",
  },
});
