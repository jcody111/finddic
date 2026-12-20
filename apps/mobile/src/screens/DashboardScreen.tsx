import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  LexoraService,
  computeReviewSummary,
  type LexoraSnapshot,
} from "@lexora/core";
import type { TranslationMessages } from "@lexora/i18n";
import type { colors } from "@lexora/design-tokens";
import type { Locale } from "@lexora/types";

type Palette = (typeof colors)["light"] | (typeof colors)["dark"];

export function DashboardScreen({
  snapshot,
  locale,
  t,
  palette,
  onOpenReview,
  onOpenQuickAdd,
  onOpenVocabulary,
}: {
  snapshot: LexoraSnapshot;
  locale: Locale;
  t: TranslationMessages;
  palette: Palette;
  onOpenReview: () => void;
  onOpenQuickAdd: () => void;
  onOpenVocabulary: () => void;
}) {
  const isRtl = locale === "fa";
  const summary = LexoraService.computeDashboard(snapshot, locale);
  const reviewSummary = computeReviewSummary(
    snapshot.words,
    snapshot.reviewStates,
    snapshot.reviewLogs,
    snapshot.learningGoals,
  );
  const goalPct = Math.min(
    100,
    reviewSummary.dailyTarget > 0
      ? Math.round((reviewSummary.reviewedToday / reviewSummary.dailyTarget) * 100)
      : 0,
  );

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.header}>
        <Text
          style={[
            styles.title,
            { color: palette.foreground, textAlign: isRtl ? "right" : "left" },
          ]}
        >
          {t.brand.name}
        </Text>
        <Text
          style={[
            styles.subtitle,
            { color: palette.foregroundMuted, textAlign: isRtl ? "right" : "left" },
          ]}
        >
          {t.dashboard.subtitle}
        </Text>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        {[
          { label: t.dashboard.totalWords, value: summary.totalWords },
          { label: t.dashboard.totalCollections, value: summary.totalCollections },
          { label: t.dashboard.knownWords, value: summary.statusBreakdown.known },
        ].map((item) => (
          <View
            key={item.label}
            style={[
              styles.statCard,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.statValue, { color: palette.foreground }]}>
              {item.value}
            </Text>
            <Text style={[styles.statLabel, { color: palette.foregroundMuted }]}>
              {item.label}
            </Text>
          </View>
        ))}
      </View>

      {/* Daily Review Card */}
      <View
        style={[
          styles.reviewCard,
          { backgroundColor: palette.accentSoft, borderColor: palette.accent },
        ]}
      >
        <View style={styles.reviewTop}>
          <View>
            <Text style={[styles.reviewTitle, { color: palette.foreground }]}>
              {t.review.title}
            </Text>
            <Text style={[styles.reviewSub, { color: palette.foregroundSecondary }]}>
              {t.review.dueToday.replace("{count}", String(reviewSummary.dueCount))}
            </Text>
          </View>
          <Text style={[styles.goalText, { color: palette.accent }]}>
            {reviewSummary.reviewedToday}/{reviewSummary.dailyTarget}
          </Text>
        </View>
        <View style={[styles.progressTrack, { backgroundColor: palette.surface }]}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${goalPct}%`,
                backgroundColor: reviewSummary.goalMet ? palette.success : palette.accent,
              },
            ]}
          />
        </View>
        <Pressable
          style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
          onPress={onOpenReview}
        >
          <Text style={styles.primaryBtnText}>{t.review.startReview}</Text>
        </Pressable>
      </View>

      {/* Recent Words */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: palette.foreground }]}>
          {t.dashboard.recentWords}
        </Text>
        <Pressable onPress={onOpenVocabulary}>
          <Text style={[styles.link, { color: palette.accent }]}>{t.common.viewAll}</Text>
        </Pressable>
      </View>

      {summary.recentWords.length === 0 ? (
        <Pressable
          onPress={onOpenQuickAdd}
          style={[
            styles.emptyCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.emptyTitle, { color: palette.foreground }]}>
            {t.dashboard.emptyTitle}
          </Text>
          <Text style={[styles.emptyDesc, { color: palette.foregroundMuted }]}>
            {t.dashboard.emptyDesc}
          </Text>
        </Pressable>
      ) : (
        <View style={styles.list}>
          {summary.recentWords.slice(0, 5).map((w) => (
            <View
              key={w.id}
              style={[
                styles.wordRow,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.wordTerm, { color: palette.foreground }]}>
                {w.term}
              </Text>
              {w.translation ? (
                <Text style={[styles.wordTrans, { color: palette.foregroundSecondary }]}>
                  {w.translation}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },
  header: { gap: 4 },
  title: { fontSize: 26, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { fontSize: 13 },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: { flex: 1, borderWidth: 1, borderRadius: 14, padding: 12, alignItems: "center" },
  statValue: { fontSize: 22, fontWeight: "700" },
  statLabel: { fontSize: 11, marginTop: 2 },
  reviewCard: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 },
  reviewTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  reviewTitle: { fontSize: 16, fontWeight: "700" },
  reviewSub: { fontSize: 12, marginTop: 2 },
  goalText: { fontSize: 14, fontWeight: "700" },
  progressTrack: { height: 7, borderRadius: 999, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 999 },
  primaryBtn: { borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  primaryBtnText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  link: { fontSize: 13, fontWeight: "600" },
  emptyCard: { borderWidth: 1, borderStyle: "dashed", borderRadius: 14, padding: 20, gap: 6 },
  emptyTitle: { fontSize: 15, fontWeight: "700", textAlign: "center" },
  emptyDesc: { fontSize: 12, textAlign: "center" },
  list: { gap: 8 },
  wordRow: { borderWidth: 1, borderRadius: 12, padding: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  wordTerm: { fontSize: 15, fontWeight: "600" },
  wordTrans: { fontSize: 13, flexShrink: 1, textAlign: "right" },
});
