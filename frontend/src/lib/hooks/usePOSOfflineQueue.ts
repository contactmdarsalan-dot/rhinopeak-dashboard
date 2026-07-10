'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppStore } from '@/lib/store';
import { createSaleInBackend } from '@/lib/api';
import type { Sale } from '@/lib/domain';

/**
 * Queued POS sale stored in localStorage.
 */
export interface QueuedSale {
  /** Unique queue entry ID */
  queueId: string;
  /** The full sale object to POST */
  sale: Sale;
  /** ISO timestamp of when it was queued */
  queuedAt: string;
  /** Number of sync attempts so far */
  retryCount: number;
}

const STORAGE_KEY = 'rhinokhata-pos-offline-queue-v1';
const MAX_RETRIES = 10;

function readQueue(): QueuedSale[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeQueue(queue: QueuedSale[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch { /* quota exceeded — silently fail */ }
}

export type SyncStatus = 'idle' | 'syncing' | 'online' | 'paused';

export interface POSOfflineQueueState {
  /** Number of sales waiting to be synced */
  queueCount: number;
  /** Current sync status */
  syncStatus: SyncStatus;
  /** All queued sales (for debugging / inspection) */
  queuedSales: QueuedSale[];
  /** Queue a new sale for later sync */
  queueSale: (sale: Sale) => void;
  /** Attempt to sync all queued sales immediately */
  syncNow: () => Promise<void>;
  /** Clear successfully synced sales from the queue */
  clearSynced: (queueIds: string[]) => void;
}

/**
 * Manages an offline queue of POS transactions.
 *
 * - Queues sales to localStorage when the backend is unreachable.
 * - Auto-syncs when the app detects it's back online.
 * - Tracks retry count and gives up after MAX_RETRIES attempts.
 */
export function usePOSOfflineQueue(): POSOfflineQueueState {
  const backendStatus = useAppStore((s) => s.backendStatus);

  const [queue, setQueue] = useState<QueuedSale[]>(() => readQueue());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const syncingRef = useRef(false);

  // Keep the queue in sync with localStorage on every change
  const updateQueue = useCallback((next: QueuedSale[]) => {
    setQueue(next);
    writeQueue(next);
  }, []);

  // ── Queue a sale ─────────────────────────────────────────────────────
  const queueSale = useCallback((sale: Sale) => {
    const entry: QueuedSale = {
      queueId: 'Q-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).substring(2, 6).toUpperCase(),
      sale,
      queuedAt: new Date().toISOString(),
      retryCount: 0,
    };
    updateQueue([...readQueue(), entry]);
  }, [updateQueue]);

  // ── Sync all queued sales ───────────────────────────────────────────
  const syncNow = useCallback(async () => {
    if (syncingRef.current) return;

    const current = readQueue();
    if (current.length === 0) return;

    syncingRef.current = true;
    setSyncStatus('syncing');

    const syncedIds: string[] = [];
    const remaining: QueuedSale[] = [];

    for (const entry of current) {
      if (entry.retryCount >= MAX_RETRIES) {
        // Give up after too many failures — keep in queue for manual inspection
        remaining.push(entry);
        continue;
      }

      try {
        await createSaleInBackend(entry.sale);
        syncedIds.push(entry.queueId);
      } catch {
        // Increment retry count
        remaining.push({ ...entry, retryCount: entry.retryCount + 1 });
      }
    }

    updateQueue(remaining);
    syncingRef.current = false;

    if (remaining.length === 0) {
      setSyncStatus('online');
      // Reset to idle after a moment
      setTimeout(() => setSyncStatus('idle'), 3000);
    } else {
      setSyncStatus('paused');
    }
  }, [updateQueue]);

  // ── Clear synced items ──────────────────────────────────────────────
  const clearSynced = useCallback((queueIds: string[]) => {
    const current = readQueue();
    updateQueue(current.filter((e) => !queueIds.includes(e.queueId)));
  }, [updateQueue]);

  // ── Auto-sync when backend comes online ────────────────────────────
  const syncTriggeredRef = useRef(false);
  useEffect(() => {
    if (backendStatus === 'online' && readQueue().length > 0 && !syncTriggeredRef.current) {
      syncTriggeredRef.current = true;
      syncNow().finally(() => { syncTriggeredRef.current = false; });
    }
  }, [backendStatus, syncNow]);

  // ── Also listen to window online/offline events ────────────────────
  useEffect(() => {
    const handleOnline = () => {
      if (readQueue().length > 0 && !syncTriggeredRef.current) {
        syncTriggeredRef.current = true;
        syncNow().finally(() => { syncTriggeredRef.current = false; });
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [syncNow]);

  return {
    queueCount: queue.length,
    syncStatus,
    queuedSales: queue,
    queueSale,
    syncNow,
    clearSynced,
  };
}
