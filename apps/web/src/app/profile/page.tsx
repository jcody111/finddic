"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  BookMarked,
  Camera,
  FilePenLine,
  FolderOpen,
  Layers,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useLexoraStore } from "@/store/use-lexora-store";
import { Button, Card, Input, Label, Textarea } from "@/components/ui/primitives";
import { fileToDataUrl, getInitials } from "@/lib/utils";

export default function ProfilePage() {
  const t = useTranslations("profile");
  const tCommon = useTranslations("common");

  const snapshot = useLexoraStore((s) => s.snapshot);
  const saveProfile = useLexoraStore((s) => s.saveProfile);
  const pushToast = useLexoraStore((s) => s.pushToast);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState<string>("");
  const [coverImage, setCoverImage] = useState<string>("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(snapshot.profile?.displayName ?? "Learner");
    setBio(snapshot.profile?.bio ?? "");
    setAvatar(snapshot.profile?.avatar ?? "");
    setCoverImage(snapshot.profile?.coverImage ?? "");
  }, [snapshot.profile]);

  const handleImagePick = async (
    file: File | undefined,
    setter: (dataUrl: string) => void,
  ) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      pushToast(tCommon("somethingWentWrong"), "error");
      return;
    }
    const dataUrl = await fileToDataUrl(file);
    setter(dataUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    try {
      await saveProfile({
        displayName: displayName.trim(),
        bio: bio.trim() || undefined,
        avatar: avatar || undefined,
        coverImage: coverImage || undefined,
      });
      pushToast(tCommon("savedSuccessfully"), "success");
    } finally {
      setSaving(false);
    }
  };

  const stats = [
    { label: t("totalWords"), value: snapshot.words.length, icon: BookMarked },
    { label: t("totalCollections"), value: snapshot.collections.length, icon: FolderOpen },
    { label: t("totalSources"), value: snapshot.sources.length, icon: Layers },
    { label: t("totalDocuments"), value: snapshot.documents.length, icon: FilePenLine },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6 max-w-3xl"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
          {t("title")}
        </h1>
        <p className="mt-1 text-sm text-[var(--fg-muted)]">{t("subtitle")}</p>
      </div>

      {/* Cover & Avatar card */}
      <Card className="overflow-hidden">
        <div
          className="relative h-36 sm:h-44 w-full bg-gradient-to-br from-[#4f46e5] via-[#6366f1] to-[#0d9488]"
          style={
            coverImage
              ? {
                  backgroundImage: `url(${coverImage})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
              : undefined
          }
        >
          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void handleImagePick(e.target.files?.[0], setCoverImage);
              e.target.value = "";
            }}
          />
          <div className="absolute bottom-3 end-3 flex items-center gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              className="bg-[var(--surface)]/90 backdrop-blur"
              onClick={() => coverInputRef.current?.click()}
            >
              <Camera className="h-3.5 w-3.5" />
              {t("uploadImage")}
            </Button>
            {coverImage ? (
              <Button
                size="icon"
                variant="secondary"
                className="h-8 w-8 bg-[var(--surface)]/90 backdrop-blur"
                onClick={() => setCoverImage("")}
                aria-label={t("removeImage")}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            ) : null}
          </div>
        </div>

        <div className="px-5 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-10 relative z-10">
            <div className="relative h-20 w-20 shrink-0 rounded-2xl border-4 border-[var(--surface)] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-2xl font-bold shadow-md overflow-hidden">
              {avatar ? (
                <img
                  src={avatar}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials(displayName)
              )}
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void handleImagePick(e.target.files?.[0], setAvatar);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 hover:opacity-100 transition-opacity cursor-pointer"
                aria-label={t("uploadImage")}
              >
                <Camera className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 min-w-0 pb-1">
              <h2 className="text-lg font-bold text-[var(--fg)] truncate">
                {displayName || "Learner"}
              </h2>
              <p className="inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--success)]" />
                {t("localNote")}
              </p>
            </div>
          </div>

          {/* Stats row */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {stats.map((s) => {
              const Icon = s.icon;
              return (
                <div
                  key={s.label}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg)] p-3 flex items-center gap-2.5"
                >
                  <Icon className="h-4 w-4 text-[var(--accent)] shrink-0" />
                  <div>
                    <p className="text-lg font-bold leading-none tabular-nums">
                      {s.value}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--fg-muted)]">{s.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Edit form */}
      <Card className="p-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="profile-name">{t("displayName")}</Label>
            <Input
              id="profile-name"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="profile-bio">{t("bio")}</Label>
            <Textarea
              id="profile-bio"
              placeholder={t("bioPlaceholder")}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="profile-avatar">{t("avatarUrl")}</Label>
              <div className="flex gap-1.5">
                <Input
                  id="profile-avatar"
                  placeholder="https://..."
                  value={avatar.startsWith("data:") ? "" : avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                />
                {avatar ? (
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={() => setAvatar("")}
                    aria-label={t("removeImage")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                ) : null}
              </div>
            </div>
            <div>
              <Label htmlFor="profile-cover">{t("coverUrl")}</Label>
              <Input
                id="profile-cover"
                placeholder="https://..."
                value={coverImage.startsWith("data:") ? "" : coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={saving}>
              {t("saveProfile")}
            </Button>
          </div>
        </form>
      </Card>
    </motion.div>
  );
}
