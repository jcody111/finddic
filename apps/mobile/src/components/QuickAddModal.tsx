import React, { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { normalizeTerm } from "@lexora/utils";
import type { LexoraSnapshot } from "@lexora/core";
import type { TranslationMessages } from "@lexora/i18n";
import type { colors } from "@lexora/design-tokens";

type Palette = (typeof colors)["light"] | (typeof colors)["dark"];

export function QuickAddModal({
  visible,
  snapshot,
  t,
  palette,
  onClose,
  onSave,
}: {
  visible: boolean;
  snapshot: LexoraSnapshot;
  t: TranslationMessages;
  palette: Palette;
  onClose: () => void;
  onSave: (input: {
    term: string;
    translation?: string;
    originalSentence?: string;
  }) => Promise<void>;
}) {
  const [term, setTerm] = useState("");
  const [translation, setTranslation] = useState("");
  const [context, setContext] = useState("");

  const isDuplicate = useMemo(() => {
    const norm = normalizeTerm(term);
    if (!norm) return false;
    return snapshot.words.some((w) => w.normalizedTerm === norm);
  }, [term, snapshot.words]);

  const handleSave = async () => {
    if (!term.trim()) return;
    await onSave({
      term: term.trim(),
      translation: translation.trim() || undefined,
      originalSentence: context.trim() || undefined,
    });
    setTerm("");
    setTranslation("");
    setContext("");
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.title, { color: palette.foreground }]}>
            {t.quickAdd.title}
          </Text>
          <TextInput
            autoFocus
            style={[styles.input, { borderColor: palette.border, color: palette.foreground }]}
            placeholder={t.quickAdd.termPlaceholder}
            placeholderTextColor={palette.foregroundMuted}
            value={term}
            onChangeText={setTerm}
          />
          {isDuplicate ? (
            <Text style={[styles.dupNote, { color: palette.warning }]}>
              {t.quickAdd.duplicateTitle}
            </Text>
          ) : null}
          <TextInput
            style={[styles.input, { borderColor: palette.border, color: palette.foreground }]}
            placeholder={t.quickAdd.translationPlaceholder}
            placeholderTextColor={palette.foregroundMuted}
            value={translation}
            onChangeText={setTranslation}
          />
          <TextInput
            style={[styles.input, { borderColor: palette.border, color: palette.foreground }]}
            placeholder={t.quickAdd.contextPlaceholder}
            placeholderTextColor={palette.foregroundMuted}
            value={context}
            onChangeText={setContext}
            multiline
          />
          <View style={styles.actions}>
            <Pressable style={styles.cancelBtn} onPress={onClose}>
              <Text style={[styles.cancelText, { color: palette.foregroundSecondary }]}>
                {t.common.cancel}
              </Text>
            </Pressable>
            <Pressable
              style={[styles.saveBtn, { backgroundColor: palette.accent }]}
              onPress={() => void handleSave()}
            >
              <Text style={styles.saveText}>
                {isDuplicate ? t.quickAdd.linkToExisting : t.quickAdd.saveWord}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, padding: 20, gap: 12 },
  title: { fontSize: 18, fontWeight: "700" },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  dupNote: { fontSize: 12, fontWeight: "600" },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 4 },
  cancelBtn: { paddingVertical: 12, paddingHorizontal: 14 },
  cancelText: { fontSize: 14, fontWeight: "600" },
  saveBtn: { borderRadius: 12, paddingVertical: 12, paddingHorizontal: 18 },
  saveText: { color: "#fff", fontSize: 14, fontWeight: "700" },
});
