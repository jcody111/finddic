import React, { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { LexoraService, type LexoraSnapshot } from "@lexora/core";
import type { TranslationMessages } from "@lexora/i18n";
import type { colors } from "@lexora/design-tokens";
import type { LearningStatus } from "@lexora/types";

type Palette = (typeof colors)["light"] | (typeof colors)["dark"];

export function VocabularyScreen({
  snapshot,
  t,
  palette,
  onChangeStatus,
  onDeleteWord,
}: {
  snapshot: LexoraSnapshot;
  t: TranslationMessages;
  palette: Palette;
  onChangeStatus: (wordId: string, status: LearningStatus) => Promise<void>;
  onDeleteWord: (wordId: string) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<LearningStatus | "all">("all");

  const filtered = useMemo(
    () =>
      LexoraService.filterWords(snapshot.words, {
        query,
        status,
        sort: "newest",
      }),
    [snapshot.words, query, status],
  );

  const cycleStatus = (cur: LearningStatus): LearningStatus =>
    cur === "new" ? "learning" : cur === "learning" ? "known" : "new";

  const statusChips: Array<LearningStatus | "all"> = ["all", "new", "learning", "known"];

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: palette.foreground }]}>
        {t.vocabulary.title}
      </Text>

      <TextInput
        style={[
          styles.input,
          { backgroundColor: palette.surface, borderColor: palette.border, color: palette.foreground },
        ]}
        placeholder={t.vocabulary.searchPlaceholder}
        placeholderTextColor={palette.foregroundMuted}
        value={query}
        onChangeText={setQuery}
      />

      <View style={styles.chips}>
        {statusChips.map((chip) => {
          const active = status === chip;
          return (
            <Pressable
              key={chip}
              onPress={() => setStatus(chip)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? palette.accentSoft : palette.surface,
                  borderColor: active ? palette.accent : palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? palette.accent : palette.foregroundSecondary },
                ]}
              >
                {chip === "all" ? t.common.all : t.status[chip]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const ctx = item.sources[0]?.originalSentence;
          return (
            <View
              style={[
                styles.card,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={styles.topRow}>
                <Text style={[styles.term, { color: palette.foreground }]}>
                  {item.term}
                </Text>
                <Pressable
                  onPress={() => void onChangeStatus(item.id, cycleStatus(item.learningStatus))}
                  style={[styles.statusBadge, { backgroundColor: palette.surfaceMuted }]}
                >
                  <Text style={[styles.statusText, { color: palette.foregroundSecondary }]}>
                    {t.status[item.learningStatus]}
                  </Text>
                </Pressable>
              </View>
              {item.translation ? (
                <Text style={[styles.translation, { color: palette.accent }]}>
                  {item.translation}
                </Text>
              ) : null}
              {ctx ? (
                <Text
                  numberOfLines={2}
                  style={[styles.context, { color: palette.foregroundMuted }]}
                >
                  “{ctx}”
                </Text>
              ) : null}
              <Pressable onPress={() => void onDeleteWord(item.id)} style={styles.deleteBtn}>
                <Text style={[styles.deleteText, { color: palette.danger }]}>
                  {t.common.delete}
                </Text>
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12 },
  title: { fontSize: 24, fontWeight: "800" },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  chips: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 12, fontWeight: "600" },
  list: { gap: 10, paddingBottom: 24 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  term: { fontSize: 16, fontWeight: "700" },
  statusBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: "600" },
  translation: { fontSize: 14, fontWeight: "600", textAlign: "right" },
  context: { fontSize: 12, fontStyle: "italic" },
  deleteBtn: { alignSelf: "flex-end", paddingTop: 4 },
  deleteText: { fontSize: 12, fontWeight: "600" },
});
