import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  buildReviewQueue,
  formatIntervalShort,
  previewIntervals,
  type LexoraSnapshot,
} from "@lexora/core";
import type { TranslationMessages } from "@lexora/i18n";
import type { colors } from "@lexora/design-tokens";
import type { Locale, ReviewRating } from "@lexora/types";

type Palette = (typeof colors)["light"] | (typeof colors)["dark"];
const RATINGS: ReviewRating[] = ["again", "hard", "good", "easy"];

export function ReviewScreen({
  snapshot,
  locale,
  t,
  palette,
  onSubmitReview,
  onBack,
}: {
  snapshot: LexoraSnapshot;
  locale: Locale;
  t: TranslationMessages;
  palette: Palette;
  onSubmitReview: (wordId: string, rating: ReviewRating) => Promise<void>;
  onBack: () => void;
}) {
  const [practiceAll, setPracticeAll] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [sessionIds, setSessionIds] = useState<string[] | null>(null);

  const wordMap = useMemo(
    () => new Map(snapshot.words.map((w) => [w.id, w])),
    [snapshot.words],
  );
  const stateMap = useMemo(
    () => new Map(snapshot.reviewStates.map((s) => [s.wordId, s])),
    [snapshot.reviewStates],
  );

  const dueQueue = useMemo(
    () =>
      buildReviewQueue(snapshot.words, snapshot.reviewStates, {
        includeAll: practiceAll,
      }),
    [snapshot.words, snapshot.reviewStates, practiceAll],
  );

  const queueIds = sessionIds ?? dueQueue.map((w) => w.id);
  const currentId = queueIds[0] ?? null;
  const current = currentId ? wordMap.get(currentId) ?? null : null;
  const currentState = currentId ? stateMap.get(currentId) ?? null : null;
  const intervals = current ? previewIntervals(currentState, current.id) : null;

  const handleRate = async (rating: ReviewRating) => {
    if (!current) return;
    await onSubmitReview(current.id, rating);
    const rest = queueIds.slice(1);
    setSessionIds(
      rating === "again" ? [...rest.slice(0, 2), current.id, ...rest.slice(2)] : rest,
    );
    setRevealed(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={onBack}>
          <Text style={[styles.back, { color: palette.accent }]}>← {t.common.back}</Text>
        </Pressable>
        <Text style={[styles.remaining, { color: palette.foregroundMuted }]}>
          {t.review.remaining.replace("{count}", String(queueIds.length))}
        </Text>
      </View>

      {!current ? (
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.term, { color: palette.foreground }]}>
            {t.review.allCaughtUpTitle}
          </Text>
          <Text style={[styles.sub, { color: palette.foregroundMuted }]}>
            {t.review.allCaughtUpDesc}
          </Text>
          <Pressable
            style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
            onPress={() => {
              setPracticeAll(true);
              setSessionIds(null);
            }}
          >
            <Text style={styles.primaryBtnText}>{t.review.reviewAgain}</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View
            style={[
              styles.card,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.term, { color: palette.foreground }]}>
              {current.term}
            </Text>
            {current.pronunciation ? (
              <Text style={[styles.sub, { color: palette.foregroundMuted }]}>
                {current.pronunciation}
              </Text>
            ) : null}

            {revealed ? (
              <View style={[styles.answerBox, { borderTopColor: palette.border }]}>
                {current.translation ? (
                  <Text style={[styles.translation, { color: palette.accent }]}>
                    {current.translation}
                  </Text>
                ) : null}
                {current.definition ? (
                  <Text style={[styles.def, { color: palette.foreground }]}>
                    {current.definition}
                  </Text>
                ) : null}
                {current.sources[0]?.originalSentence ? (
                  <Text style={[styles.context, { color: palette.foregroundSecondary }]}>
                    “{current.sources[0].originalSentence}”
                  </Text>
                ) : null}
              </View>
            ) : (
              <Text style={[styles.hint, { color: palette.foregroundMuted }]}>
                {t.review.tapToReveal}
              </Text>
            )}
          </View>

          {!revealed ? (
            <Pressable
              style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
              onPress={() => setRevealed(true)}
            >
              <Text style={styles.primaryBtnText}>{t.review.showAnswer}</Text>
            </Pressable>
          ) : (
            <View style={styles.ratingGrid}>
              {RATINGS.map((rating) => (
                <Pressable
                  key={rating}
                  onPress={() => void handleRate(rating)}
                  style={[
                    styles.ratingBtn,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <Text style={[styles.ratingLabel, { color: palette.foreground }]}>
                    {t.review.ratings[rating]}
                  </Text>
                  <Text style={[styles.ratingInterval, { color: palette.foregroundMuted }]}>
                    {intervals
                      ? formatIntervalShort(intervals[rating].intervalDays, locale)
                      : ""}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 16 },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  back: { fontSize: 14, fontWeight: "600" },
  remaining: { fontSize: 12 },
  card: { borderWidth: 1, borderRadius: 18, padding: 24, gap: 12, minHeight: 260, justifyContent: "center" },
  term: { fontSize: 30, fontWeight: "800", textAlign: "center" },
  sub: { fontSize: 14, textAlign: "center" },
  hint: { fontSize: 12, textAlign: "center", marginTop: 8 },
  answerBox: { borderTopWidth: 1, paddingTop: 14, marginTop: 8, gap: 8 },
  translation: { fontSize: 20, fontWeight: "700", textAlign: "center" },
  def: { fontSize: 14, textAlign: "center" },
  context: { fontSize: 12, fontStyle: "italic", textAlign: "center" },
  primaryBtn: { borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  primaryBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  ratingGrid: { flexDirection: "row", gap: 8 },
  ratingBtn: { flex: 1, borderWidth: 1, borderRadius: 12, paddingVertical: 12, alignItems: "center", gap: 2 },
  ratingLabel: { fontSize: 13, fontWeight: "700" },
  ratingInterval: { fontSize: 11 },
});
