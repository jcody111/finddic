"use client";

import { create } from "zustand";
import { LexoraService, type LexoraSnapshot } from "@lexora/core";
import type {
  CreateCollectionInput,
  CreateDocumentInput,
  CreateSourceInput,
  Locale,
  QuickAddResult,
  QuickAddWordInput,
  ReviewRating,
  UpdateCollectionInput,
  UpdateDocumentInput,
  UpdateSourceInput,
  UpdateWordInput,
  UserProfile,
} from "@lexora/types";
import { ensureLexoraInitialized, getLexoraClient } from "@/lib/services";

export interface QuickAddPrefill {
  term?: string;
  originalSentence?: string;
  pageNumber?: number;
  sourceId?: string;
  sourceLabel?: string;
  collectionIds?: string[];
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: "default" | "success" | "error";
}

interface LexoraStoreState {
  hydrated: boolean;
  loading: boolean;
  error: string | null;
  snapshot: LexoraSnapshot;

  // Preferences
  locale: Locale;
  sidebarCollapsed: boolean;

  // Modals
  quickAddOpen: boolean;
  quickAddPrefill: QuickAddPrefill | null;
  searchOpen: boolean;

  // Toasts
  toasts: ToastMessage[];

  // Actions
  init: () => Promise<void>;
  refresh: () => Promise<void>;
  setLocale: (locale: Locale) => void;
  toggleSidebar: () => void;
  openQuickAdd: (prefill?: QuickAddPrefill) => void;
  closeQuickAdd: () => void;
  setSearchOpen: (open: boolean) => void;
  pushToast: (text: string, tone?: ToastMessage["tone"]) => void;
  dismissToast: (id: string) => void;

  // Domain mutations
  quickAddWord: (input: QuickAddWordInput) => Promise<QuickAddResult>;
  updateWord: (id: string, patch: UpdateWordInput) => Promise<void>;
  deleteWord: (id: string) => Promise<void>;
  linkWordCollection: (wordId: string, collectionId: string) => Promise<void>;
  unlinkWordCollection: (wordId: string, collectionId: string) => Promise<void>;
  addWordContext: (params: {
    wordId: string;
    sourceId?: string;
    newSource?: CreateSourceInput;
    originalSentence?: string;
    pageNumber?: number;
  }) => Promise<void>;
  removeWordContext: (wordSourceId: string) => Promise<void>;

  createCollection: (input: CreateCollectionInput) => Promise<string>;
  updateCollection: (id: string, patch: UpdateCollectionInput) => Promise<void>;
  deleteCollection: (id: string) => Promise<void>;

  createSource: (input: CreateSourceInput) => Promise<string>;
  updateSource: (id: string, patch: UpdateSourceInput) => Promise<void>;
  deleteSource: (id: string) => Promise<void>;

  createDocument: (input: CreateDocumentInput) => Promise<string>;
  updateDocument: (id: string, patch: UpdateDocumentInput) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;

  saveProfile: (input: Omit<UserProfile, "id" | "createdAt" | "updatedAt">) => Promise<void>;
  submitReview: (wordId: string, rating: ReviewRating) => Promise<void>;
  updateDailyGoal: (dailyTarget: number) => Promise<void>;
  clearAllData: () => Promise<void>;
  importJsonBackup: (payload: unknown, mode: "merge" | "replace") => Promise<void>;
  exportJsonBackup: () => Promise<string>;
  exportWordsCsv: () => Promise<string>;
  exportWordsAnkiTsv: () => Promise<string>;
}

const emptySnapshot: LexoraSnapshot = {
  words: [],
  collections: [],
  sources: [],
  documents: [],
  profile: null,
  reviewStates: [],
  reviewLogs: [],
  learningGoals: null,
};

const LOCALE_STORAGE_KEY = "lexora_locale";
const SIDEBAR_STORAGE_KEY = "lexora_sidebar_collapsed";

function readInitialLocale(): Locale {
  if (typeof window === "undefined") return "en";
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return saved === "fa" ? "fa" : "en";
  } catch {
    return "en";
  }
}

function readInitialSidebar(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getService(): LexoraService {
  return getLexoraClient().service;
}

export const useLexoraStore = create<LexoraStoreState>((set, get) => ({
  hydrated: false,
  loading: false,
  error: null,
  snapshot: emptySnapshot,

  locale: "en",
  sidebarCollapsed: false,

  quickAddOpen: false,
  quickAddPrefill: null,
  searchOpen: false,

  toasts: [],

  init: async () => {
    if (get().hydrated || get().loading) return;
    set({
      loading: true,
      error: null,
      locale: readInitialLocale(),
      sidebarCollapsed: readInitialSidebar(),
    });
    try {
      const service = await ensureLexoraInitialized();
      const snapshot = await service.getSnapshot();
      set({ snapshot, hydrated: true, loading: false });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Failed to initialize local database",
        loading: false,
      });
    }
  },

  refresh: async () => {
    try {
      const snapshot = await getService().getSnapshot();
      set({ snapshot, error: null });
    } catch (err) {
      set({ error: err instanceof Error ? err.message : "Failed to refresh data" });
    }
  },

  setLocale: (locale) => {
    set({ locale });
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
      } catch {
        // ignore storage errors
      }
      document.documentElement.lang = locale;
      document.documentElement.dir = locale === "fa" ? "rtl" : "ltr";
    }
  },

  toggleSidebar: () => {
    const next = !get().sidebarCollapsed;
    set({ sidebarCollapsed: next });
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
    }
  },

  openQuickAdd: (prefill) => {
    set({ quickAddOpen: true, quickAddPrefill: prefill ?? null });
  },

  closeQuickAdd: () => {
    set({ quickAddOpen: false, quickAddPrefill: null });
  },

  setSearchOpen: (open) => {
    set({ searchOpen: open });
  },

  pushToast: (text, tone = "default") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({ toasts: [...state.toasts.slice(-3), { id, text, tone }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 3200);
  },

  dismissToast: (id) => {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },

  quickAddWord: async (input) => {
    const result = await getService().quickAddWord(input);
    await get().refresh();
    return result;
  },

  updateWord: async (id, patch) => {
    await getService().updateWord(id, patch);
    await get().refresh();
  },

  deleteWord: async (id) => {
    await getService().deleteWord(id);
    await get().refresh();
  },

  linkWordCollection: async (wordId, collectionId) => {
    await getService().linkWordToCollection(wordId, collectionId);
    await get().refresh();
  },

  unlinkWordCollection: async (wordId, collectionId) => {
    await getService().unlinkWordFromCollection(wordId, collectionId);
    await get().refresh();
  },

  addWordContext: async (params) => {
    await getService().addWordSourceContext(params);
    await get().refresh();
  },

  removeWordContext: async (wordSourceId) => {
    await getService().removeWordSourceContext(wordSourceId);
    await get().refresh();
  },

  createCollection: async (input) => {
    const col = await getService().createCollection(input);
    await get().refresh();
    return col.id;
  },

  updateCollection: async (id, patch) => {
    await getService().updateCollection(id, patch);
    await get().refresh();
  },

  deleteCollection: async (id) => {
    await getService().deleteCollection(id);
    await get().refresh();
  },

  createSource: async (input) => {
    const src = await getService().createSource(input);
    await get().refresh();
    return src.id;
  },

  updateSource: async (id, patch) => {
    await getService().updateSource(id, patch);
    await get().refresh();
  },

  deleteSource: async (id) => {
    await getService().deleteSource(id);
    await get().refresh();
  },

  createDocument: async (input) => {
    const doc = await getService().createDocument(input);
    await get().refresh();
    return doc.id;
  },

  updateDocument: async (id, patch) => {
    await getService().updateDocument(id, patch);
    await get().refresh();
  },

  deleteDocument: async (id) => {
    await getService().deleteDocument(id);
    await get().refresh();
  },

  saveProfile: async (input) => {
    await getService().saveProfile(input);
    await get().refresh();
  },

  submitReview: async (wordId, rating) => {
    await getService().submitWordReview(wordId, rating);
    await get().refresh();
  },

  updateDailyGoal: async (dailyTarget) => {
    await getService().updateDailyGoal(dailyTarget);
    await get().refresh();
  },

  clearAllData: async () => {
    await getService().clearAllData();
    await get().refresh();
  },

  importJsonBackup: async (payload, mode) => {
    await getService().importJsonBackup(payload, mode);
    await get().refresh();
  },

  exportJsonBackup: async () => {
    const backup = await getService().exportJsonBackup();
    return JSON.stringify(backup, null, 2);
  },

  exportWordsCsv: async () => {
    return getService().exportWordsCsv();
  },

  exportWordsAnkiTsv: async () => {
    return getService().exportWordsAnkiTsv();
  },
}));
