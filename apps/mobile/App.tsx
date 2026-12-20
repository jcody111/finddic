import React, { useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SQLite from "expo-sqlite";
import { LexoraService, seedStarterDataIfNeeded, type LexoraSnapshot } from "@lexora/core";
import { colors } from "@lexora/design-tokens";
import { messagesByLocale } from "@lexora/i18n";
import {
  createSqliteRepositories,
  initLexoraSqliteSchema,
} from "./src/db/sqlite-repositories";

/**
 * Starter React Native + Expo entry point for LEXORA.
 * Demonstrates real native persistence (expo-sqlite) reusing @lexora/core,
 * @lexora/design-tokens, and @lexora/i18n without duplicating business logic.
 */
export default function App() {
  const [service, setService] = useState<LexoraService | null>(null);
  const [snapshot, setSnapshot] = useState<LexoraSnapshot | null>(null);
  const [term, setTerm] = useState("");
  const [translation, setTranslation] = useState("");

  const t = messagesByLocale.en;
  const palette = colors.light;

  useEffect(() => {
    let mounted = true;
    (async () => {
      const db = await SQLite.openDatabaseAsync("lexora.db");
      await initLexoraSqliteSchema(db);
      const repos = createSqliteRepositories(db);
      const svc = new LexoraService(repos);
      await seedStarterDataIfNeeded(repos, svc);
      const snap = await svc.getSnapshot();
      if (mounted) {
        setService(svc);
        setSnapshot(snap);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleQuickAdd = async () => {
    if (!service || !term.trim()) return;
    await service.quickAddWord({
      term: term.trim(),
      translation: translation.trim() || undefined,
    });
    setTerm("");
    setTranslation("");
    setSnapshot(await service.getSnapshot());
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={[styles.brand, { color: palette.accent }]}>{t.brand.name}</Text>
        <Text style={[styles.tagline, { color: palette.foregroundMuted }]}>
          {t.brand.tagline}
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <TextInput
          style={[styles.input, { borderColor: palette.border, color: palette.foreground }]}
          placeholder={t.quickAdd.termPlaceholder}
          placeholderTextColor={palette.foregroundMuted}
          value={term}
          onChangeText={setTerm}
        />
        <TextInput
          style={[styles.input, { borderColor: palette.border, color: palette.foreground }]}
          placeholder={t.quickAdd.translationPlaceholder}
          placeholderTextColor={palette.foregroundMuted}
          value={translation}
          onChangeText={setTranslation}
        />
        <Pressable
          style={[styles.button, { backgroundColor: palette.accent }]}
          onPress={() => void handleQuickAdd()}
        >
          <Text style={styles.buttonText}>{t.quickAdd.saveWord}</Text>
        </Pressable>
      </View>

      <FlatList
        data={snapshot?.words ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View
            style={[
              styles.wordItem,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.wordTerm, { color: palette.foreground }]}>{item.term}</Text>
            {item.translation ? (
              <Text style={[styles.wordTrans, { color: palette.foregroundSecondary }]}>
                {item.translation}
              </Text>
            ) : null}
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  header: { marginBottom: 16 },
  brand: { fontSize: 24, fontWeight: "700", letterSpacing: -0.5 },
  tagline: { fontSize: 13, marginTop: 2 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 10, marginBottom: 16 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  button: { borderRadius: 10, paddingVertical: 12, alignItems: "center" },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 15 },
  list: { gap: 10 },
  wordItem: { borderWidth: 1, borderRadius: 12, padding: 14 },
  wordTerm: { fontSize: 16, fontWeight: "600" },
  wordTrans: { fontSize: 14, marginTop: 4, textAlign: "right" },
});
