/**
 * Optional future cloud-sync contracts.
 * Kept strictly platform-independent so Web and Expo Mobile share the same sync boundary.
 */
import type { LexoraBackupPayload } from "@lexora/types";

export type SyncState = "local-only" | "idle" | "syncing" | "error";

export interface SyncStatus {
  state: SyncState;
  lastSyncedAt?: string;
  pendingChanges: number;
  errorMessage?: string;
}

export interface SyncResult {
  pulledCount: number;
  pushedCount: number;
  syncedAt: string;
}

export interface ISyncAdapter {
  readonly id: string;
  getStatus(): Promise<SyncStatus>;
  push(payload: LexoraBackupPayload): Promise<SyncResult>;
  pull(sinceIso?: string): Promise<LexoraBackupPayload | null>;
}

export class LocalOnlySyncAdapter implements ISyncAdapter {
  readonly id = "local-only";

  async getStatus(): Promise<SyncStatus> {
    return {
      state: "local-only",
      pendingChanges: 0,
    };
  }

  async push(): Promise<SyncResult> {
    return {
      pulledCount: 0,
      pushedCount: 0,
      syncedAt: new Date().toISOString(),
    };
  }

  async pull(): Promise<null> {
    return null;
  }
}
