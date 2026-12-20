import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { DEFAULT_DAILY_TARGET, type LexoraSnapshot } from "@lexora/core";
import type { TranslationMessages } from "@lexora/i18n";
import type { colors } from "@lexora/design-tokens";
import type { Locale } from "@lexora/types";

type Palette = (typeof colors)["light"] | (typeof colors)["dark"];

export function ProfileScreen({
  snapshot,
  locale,
  t,
  palette,
  onSaveProfile,
  onChangeLocale,
  onChangeGoal,
}: {
  snapshot: LexoraSnapshot;
  locale: Locale;
  t: TranslationMessages;
  palette: Palette;
  onSaveProfile: (name: string, bio: string) => Promise<void>;
  onChangeLocale: (next: Locale) => Promise<void>;
  onChangeGoal: (target: number) => Promise<void>;
}) {
  const [name, setName] = useState(snapshot.profile?.displayName ?? "Learner");
  const [bio, setBio] = useState(snapshot.profile?.bio ?? "");
  const dailyTarget = snapshot.learningGoals?.dailyTarget ?? DEFAULT_DAILY_TARGET;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={[styles.title, { color: palette.foreground }]}>{t.profile.title}</Text>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.label, { color: palette.foregroundSecondary }]}>
          {t.profile.displayName}
        </Text>
        <TextInput
          style={[styles.input, { borderColor: palette.border, color: palette.foreground }]}
          value={name}
          onChangeText={setName}
        />
        <Text style={[styles.label, { color: palette.foregroundSecondary }]}>
          {t.profile.bio}
        </Text>
        <TextInput
          style={[styles.input, { borderColor: palette.border, color: palette.foreground }]}
          value={bio}
          onChangeText={setBio}
          multiline
        />
        <Pressable
          style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
          onPress={() => void onSaveProfile(name, bio)}
        >
          <Text style={styles.primaryBtnText}>{t.profile.saveProfile}</Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.label, { color: palette.foregroundSecondary }]}>
          {t.settings.language}
        </Text>
        <View style={styles.row}>
          {(["en", "fa"] as const).map((lang) => {
            const active = locale === lang;
            return (
              <Pressable
                key={lang}
                onPress={() => void onChangeLocale(lang)}
                style={[
                  styles.optionBtn,
                  {
                    backgroundColor: active ? palette.accentSoft : palette.background,
                    borderColor: active ? palette.accent : palette.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    { color: active ? palette.accent : palette.foreground },
                  ]}
                >
                  {lang === "en" ? "English (LTR)" : "فارسی (RTL)"}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.label, { color: palette.foregroundSecondary }]}>
          {t.review.dailyTargetLabel}
        </Text>
        <View style={styles.row}>
          {[5, 10, 20, 30].map((target) => {
            const active = dailyTarget === target;
            return (
              <Pressable
                key={target}
                onPress={() => void onChangeGoal(target)}
                style={[
                  styles.optionBtn,
                  {
                    backgroundColor: active ? palette.accentSoft : palette.background,
                    borderColor: active ? palette.accent : palette.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    { color: active ? palette.accent : palette.foreground },
                  ]}
                >
                  {target}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 14, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: "800" },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10 },
  label: { fontSize: 12, fontWeight: "600" },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  primaryBtn: { borderRadius: 12, paddingVertical: 12, alignItems: "center", marginTop: 4 },
  primaryBtnText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  row: { flexDirection: "row", gap: 8 },
  optionBtn: { flex: 1, borderWidth: 1, borderRadius: 10, paddingVertical: 10, alignItems: "center" },
  optionText: { fontSize: 13, fontWeight: "600" },
});
