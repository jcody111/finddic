"use client";

import {
  BookOpen,
  FileText,
  Globe,
  Headphones,
  Layers,
  Music,
  Newspaper,
  PenLine,
  PlaySquare,
} from "lucide-react";
import type { SourceType } from "@lexora/types";

export function SourceIcon({
  type,
  className = "h-4 w-4",
}: {
  type: SourceType;
  className?: string;
}) {
  switch (type) {
    case "book":
      return <BookOpen className={className} />;
    case "pdf":
      return <FileText className={className} />;
    case "article":
      return <Newspaper className={className} />;
    case "music":
      return <Music className={className} />;
    case "podcast":
      return <Headphones className={className} />;
    case "video":
      return <PlaySquare className={className} />;
    case "website":
      return <Globe className={className} />;
    case "manual":
      return <PenLine className={className} />;
    default:
      return <Layers className={className} />;
  }
}

export const SOURCE_TYPES: SourceType[] = [
  "book",
  "pdf",
  "article",
  "music",
  "podcast",
  "video",
  "website",
  "manual",
  "other",
];
