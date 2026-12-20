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
import type { SourceType } from "@lexora/types";

type Palette = (typeof colors)["light"] | (typeof colors)["dark"];

export function CollectionsScreen({
  snapshot,
  t,
  palette,
  onCreateCollection,
}: {
  snapshot: LexoraSnapshot;
  t: TranslationMessages;
  palette: Palette;
  onCreateCollection: (title: string, sourceType: SourceType) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [newTitle, setNewTitle] = useState("");

  const filtered = useMemo(
    () =>
      LexoraService.filterCollections(snapshot.collections, {
        query,
        sort: "updated",
      }),
    [snapshot.collections, query],
  );

  const handleAdd = async () => {
    if (!newTitle.trim()) return;
    await onCreateCollection(newTitle.trim(), "book");
    setNewTitle("");
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: palette.foreground }]}>
        {t.collections.title}
      </Text>

      <TextInput
        style={[
          styles.input,
          { backgroundColor: palette.surface, borderColor: palette.border, color: palette.foreground },
        ]}
        placeholder={t.collections.searchPlaceholder}
        placeholderTextColor={palette.foregroundMuted}
        value={query}
        onChangeText={setQuery}
      />

      <View style={styles.addRow}>
        <TextInput
          style={[
            styles.input,
            styles.flex,
            { backgroundColor: palette.surface, borderColor: palette.border, color: palette.foreground },
          ]}
          placeholder={t.collections.titlePlaceholder}
          placeholderTextColor={palette.foregroundMuted}
          value={newTitle}
          onChangeText={setNewTitle}
        />
        <Pressable
          style={[styles.addBtn, { backgroundColor: palette.accent }]}
          onPress={() => void handleAdd()}
        >
          <Text style={styles.addBtnText}>+</Text>
        </Pressable>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const pct =
            item.wordCount > 0 ? Math.round((item.knownCount / item.wordCount) * 100) : 0;
          return (
            <View
              style={[
                styles.card,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={styles.cardTop}>
                <View style={styles.dotRow}>
                  <View
                    style={[styles.dot, { backgroundColor: item.color ?? palette.accent }]}
                  />
                  <Text style={[styles.cardTitle, { color: palette.foreground }]}>
                    {item.title}
                  </Text>
                </View>
                <Text style={[styles.count, { color: palette.foregroundMuted }]}>
                  {t.common.wordsCount.replace("{count}", String(item.wordCount))}
                </Text>
              </View>
              {item.description ? (
                <Text style={[styles.desc, { color: palette.foregroundSecondary }]}>
                  {item.description}
                </Text>
              ) : null}
              <View style={[styles.track, { backgroundColor: palette.surfaceMuted }]}>
                <View
                  style={[
                    styles.fill,
                    { width: `${pct}%`, backgroundColor: item.color ?? palette.accent },
                  ]}
                />
              </View>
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
  flex: { flex: 1 },
  addRow: { flexDirection: "row", gap: 8 },
  addBtn: { width: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  addBtnText: { color: "#fff", fontSize: 22, fontWeight: "600" },
  list: { gap: 10, paddingBottom: 24 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 8 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dotRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 99 },
  cardTitle: { fontSize: 15, fontWeight: "700" },
  count: { fontSize: 12 },
  desc: { fontSize: 12 },
  track: { height: 6, borderRadius: 999, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 999 },
});
