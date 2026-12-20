import { LexoraService, seedStarterDataIfNeeded } from "@lexora/core";
import type { LexoraRepositories } from "@lexora/database";
import type { StoredFileMeta } from "@lexora/types";
import { createId, nowIso } from "@lexora/utils";
import { getLexoraDb, type StoredFileBlob } from "./db/dexie-db";
import { createDexieRepositories } from "./db/repositories";

let reposSingleton: LexoraRepositories | null = null;
let serviceSingleton: LexoraService | null = null;
let initializedPromise: Promise<void> | null = null;

export function getLexoraClient(): {
  repos: LexoraRepositories;
  service: LexoraService;
} {
  if (!reposSingleton || !serviceSingleton) {
    const db = getLexoraDb();
    reposSingleton = createDexieRepositories(db);
    serviceSingleton = new LexoraService(reposSingleton);
  }
  return { repos: reposSingleton, service: serviceSingleton };
}

export async function ensureLexoraInitialized(): Promise<LexoraService> {
  const { repos, service } = getLexoraClient();
  if (!initializedPromise) {
    initializedPromise = seedStarterDataIfNeeded(repos, service).then(() => undefined);
  }
  await initializedPromise;
  return service;
}

// Local PDF / binary file storage helpers (IndexedDB, web-only)
export async function saveLocalPdfFile(file: File): Promise<{
  fileMeta: StoredFileMeta;
  sourceId: string;
}> {
  const db = getLexoraDb();
  const { service } = getLexoraClient();
  const buffer = await file.arrayBuffer();
  const fileId = createId("pdf");
  const cleanTitle = file.name.replace(/\.pdf$/i, "").trim() || file.name;

  const source = await service.createSource({
    title: cleanTitle,
    type: "pdf",
    fileId,
    description: `Local PDF (${Math.max(1, Math.round(file.size / 1024))} KB)`,
  });

  const record: StoredFileBlob = {
    id: fileId,
    name: file.name,
    mimeType: file.type || "application/pdf",
    size: file.size,
    sourceId: source.id,
    createdAt: nowIso(),
    data: buffer,
  };

  await db.files.put(record);
  const { data: _data, ...fileMeta } = record;
  return { fileMeta, sourceId: source.id };
}

export async function listLocalPdfFiles(): Promise<StoredFileMeta[]> {
  const db = getLexoraDb();
  const rows = await db.files.toArray();
  return rows
    .map(({ data: _data, ...meta }) => meta)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getLocalPdfBlob(fileId: string): Promise<StoredFileBlob | null> {
  const db = getLexoraDb();
  return (await db.files.get(fileId)) ?? null;
}

export async function deleteLocalPdfFile(fileId: string): Promise<void> {
  const db = getLexoraDb();
  await db.files.delete(fileId);
}
