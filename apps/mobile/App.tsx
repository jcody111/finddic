import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SQLite from "expo-sqlite";
import { LexoraService, seedStarterDataIfNeeded, type LexoraSnapshot } from "@lexora/core";
import type { LexoraRepositories } from "@lexora/database";
import { colors } from "@lexora/design-tokens";
import { messagesByLocale } from "@lexora/i18n";
import type { Locale } from "@lexora/types";
import {
  createSqliteRepositories,
  initLexoraSqliteSchema,
} from "./src/db/sqlite-repositories";
import { DashboardScreen } from "./src/screens/DashboardScreen";
import { CollectionsScreen } from "./src/screens/CollectionsScreen";
import { VocabularyScreen } from "./src/screens/VocabularyScreen";
import { ReviewScreen } from "./src/screens/ReviewScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { QuickAddModal } from "./src/components/QuickAddModal";

type Tab = "home" | "collections" | "vocabulary" | "profile" | "review";
const LOCALE_KEY = "lexora_locale";

/**
 * Native React Native + Expo application for LEXORA.
 * Implements the 5-item mobile bottom navigation (Home, Collections, central +,
 * Vocabulary, Profile) plus SM-2 Review, backed by expo-sqlite and shared @lexora/* packages.
 */
export default function App() {
  const scheme = useColorScheme();
  const palette = scheme === "dark" ? colors.dark : colors.light;

  const [repos, setRepos] = useState<LexoraRepositories | null>(null);
  const [service, setService] = useState<LexoraService | null>(null);
  const [snapshot, setSnapshot] = useState<LexoraSnapshot | null>(null);
  const [locale, setLocale] = useState<Locale>("en");
  const [tab, setTab] = useState<Tab>("home");
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const t = messagesByLocale[locale];

  const refresh = useCallback(async (svc: LexoraService) => {
    setSnapshot(await svc.getSnapshot());
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const db = await SQLite.openDatabaseAsync("lexora.db");
      await initLexoraSqliteSchema(db);
      const nextRepos = createSqliteRepositories(db);
      const svc = new LexoraService(nextRepos);
      await seedStarterDataIfNeeded(nextRepos, svc);
      const savedLocale = await nextRepos.metadata.get<Locale>(LOCALE_KEY);
      const snap = await svc.getSnapshot();
      if (mounted) {
        setRepos(nextRepos);
        setService(svc);
        if (savedLocale === "fa" || savedLocale === "en") setLocale(savedLocale);
        setSnapshot(snap);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  if (!service || !snapshot) {
    return (
      <SafeAreaView style={[styles.loader, { backgroundColor: palette.background }]}>
        <StatusBar style={scheme === "dark" ? "light" : "dark"} />
        <ActivityIndicator size="large" color={palette.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]}>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />

      <View style={styles.body}>
        {tab === "home" ? (
          <DashboardScreen
            snapshot={snapshot}
            locale={locale}
            t={t}
            palette={palette}
            onOpenReview={() => setTab("review")}
            onOpenQuickAdd={() => setQuickAddOpen(true)}
            onOpenVocabulary={() => setTab("vocabulary")}
          />
        ) : tab === "collections" ? (
          <CollectionsScreen
            snapshot={snapshot}
            t={t}
            palette={palette}
            onCreateCollection={async (title, sourceType) => {
              await service.createCollection({ title, sourceType });
              await refresh(service);
            }}
          />
        ) : tab === "vocabulary" ? (
          <VocabularyScreen
            snapshot={snapshot}
            t={t}
            palette={palette}
            onChangeStatus={async (id, learningStatus) => {
              await service.updateWord(id, { learningStatus });
              await refresh(service);
            }}
            onDeleteWord={async (id) => {
              await service.deleteWord(id);
              await refresh(service);
            }}
          />
        ) : tab === "review" ? (
          <ReviewScreen
            snapshot={snapshot}
            locale={locale}
            t={t}
            palette={palette}
            onSubmitReview={async (id, rating) => {
              await service.submitWordReview(id, rating);
              await refresh(service);
            }}
            onBack={() => setTab("home")}
          />
        ) : (
          <ProfileScreen
            snapshot={snapshot}
            locale={locale}
            t={t}
            palette={palette}
            onSaveProfile={async (displayName, bio) => {
              await service.saveProfile({ displayName, bio });
              await refresh(service);
            }}
            onChangeLocale={async (next) => {
              setLocale(next);
              await repos?.metadata.set(LOCALE_KEY, next);
            }}
            onChangeGoal={async (target) => {
              await service.updateDailyGoal(target);
              await refresh(service);
            }}
          />
        )}
      </View>

      {/* 5-item bottom navigation with central elevated Quick Add button */}
      <View
        style={[
          styles.tabBar,
          { backgroundColor: palette.surface, borderTopColor: palette.border },
        ]}
      >
        <Pressable style={styles.tabItem} onPress={() => setTab("home")}>
          <Text
            style={[
              styles.tabLabel,
              { color: tab === "home" || tab === "review" ? palette.accent : palette.foregroundMuted },
            ]}
          >
            {t.nav.dashboard}
          </Text>
        </Pressable>

        <Pressable style={styles.tabItem} onPress={() => setTab("collections")}>
          <Text
            style={[
              styles.tabLabel,
              { color: tab === "collections" ? palette.accent : palette.foregroundMuted },
            ]}
          >
            {t.nav.collections}
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.fab,
            { backgroundColor: palette.accent, borderColor: palette.background },
          ]}
          onPress={() => setQuickAddOpen(true)}
        >
          <Text style={styles.fabText}>+</Text>
        </Pressable>

        <Pressable style={styles.tabItem} onPress={() => setTab("vocabulary")}>
          <Text
            style={[
              styles.tabLabel,
              { color: tab === "vocabulary" ? palette.accent : palette.foregroundMuted },
            ]}
          >
            {t.nav.vocabulary}
          </Text>
        </Pressable>

        <Pressable style={styles.tabItem} onPress={() => setTab("profile")}>
          <Text
            style={[
              styles.tabLabel,
              { color: tab === "profile" ? palette.accent : palette.foregroundMuted },
            ]}
          >
            {t.nav.profile}
          </Text>
        </Pressable>
      </View>

      <QuickAddModal
        visible={quickAddOpen}
        snapshot={snapshot}
        t={t}
        palette={palette}
        onClose={() => setQuickAddOpen(false)}
        onSave={async (input) => {
          await service.quickAddWord(input);
          await refresh(service);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, justifyContent: "center", alignItems: "center" },
  container: { flex: 1 },
  body: { flex: 1 },
  tabBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    height: 64,
    borderTopWidth: 1,
    paddingHorizontal: 8,
  },
  tabItem: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 8 },
  tabLabel: { fontSize: 11, fontWeight: "600" },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 3,
    marginTop: -22,
    alignItems: "center",
    justifyContent: "center",
  },
  fabText: { color: "#fff", fontSize: 28, fontWeight: "500", marginTop: -2 },
});
