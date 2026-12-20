"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { collectionColors } from "@lexora/design-tokens";
import { parseTagsInput } from "@lexora/utils";
import type { CollectionWithStats, SourceType } from "@lexora/types";
import { useLexoraStore } from "@/store/use-lexora-store";
import { Button, Input, Label, Modal, Select, Textarea } from "@/components/ui/primitives";
import { SOURCE_TYPES } from "@/components/ui/source-icon";
import { cn } from "@/lib/utils";

export function CollectionModal({
  open,
  onClose,
  initial,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  initial?: CollectionWithStats | null;
  onSaved?: (id: string) => void;
}) {
  const t = useTranslations("collections");
  const tCommon = useTranslations("common");
  const tSource = useTranslations("sourceTypes");

  const createCollection = useLexoraStore((s) => s.createCollection);
  const updateCollection = useLexoraStore((s) => s.updateCollection);
  const pushToast = useLexoraStore((s) => s.pushToast);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sourceType, setSourceType] = useState<SourceType>("book");
  const [color, setColor] = useState<string>(collectionColors[0].hex);
  const [tagsInput, setTagsInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(initial?.title ?? "");
    setDescription(initial?.description ?? "");
    setSourceType(initial?.sourceType ?? "book");
    setColor(initial?.color ?? collectionColors[0].hex);
    setTagsInput(initial?.tags.join(", ") ?? "");
  }, [open, initial]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        sourceType,
        color,
        tags: parseTagsInput(tagsInput),
      };
      if (initial) {
        await updateCollection(initial.id, payload);
        pushToast(tCommon("savedSuccessfully"), "success");
        onSaved?.(initial.id);
      } else {
        const id = await createCollection(payload);
        pushToast(tCommon("savedSuccessfully"), "success");
        onSaved?.(id);
      }
      onClose();
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : tCommon("somethingWentWrong"),
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? t("editCollection") : t("newCollection")}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="col-title">{t("titleLabel")} *</Label>
          <Input
            id="col-title"
            autoFocus
            required
            placeholder={t("titlePlaceholder")}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="col-type">{t("sourceTypeLabel")}</Label>
          <Select
            id="col-type"
            value={sourceType}
            onChange={(e) => setSourceType(e.target.value as SourceType)}
          >
            {SOURCE_TYPES.map((st) => (
              <option key={st} value={st}>
                {tSource(st)}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label>{t("colorLabel")}</Label>
          <div className="flex flex-wrap gap-2">
            {collectionColors.map((swatch) => (
              <button
                key={swatch.id}
                type="button"
                aria-label={swatch.label}
                onClick={() => setColor(swatch.hex)}
                className={cn(
                  "h-7 w-7 rounded-full transition-transform cursor-pointer border-2",
                  color === swatch.hex
                    ? "scale-110 border-[var(--fg)]"
                    : "border-transparent hover:scale-105",
                )}
                style={{ backgroundColor: swatch.hex }}
              />
            ))}
          </div>
        </div>

        <div>
          <Label htmlFor="col-desc">{t("descriptionLabel")}</Label>
          <Textarea
            id="col-desc"
            placeholder={t("descriptionPlaceholder")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="col-tags">{t("tagsLabel")}</Label>
          <Input
            id="col-tags"
            placeholder={tCommon("tagsPlaceholder")}
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            {tCommon("cancel")}
          </Button>
          <Button type="submit" disabled={submitting}>
            {initial ? tCommon("save") : tCommon("create")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
