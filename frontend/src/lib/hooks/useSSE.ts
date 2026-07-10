'use client';

import { useEffect, useRef } from 'react';
import { useAppStore } from '@/lib/store';
import { apiUrl } from '@/lib/api';

const SSE_RECONNECT_DELAY = 3000;

async function readSSEStream(
  url: string,
  token: string,
  onNotification: (data: unknown) => void,
  onUnreadCount: (count: number) => void,
  onError: () => void,
  abortSignal: AbortSignal,
): Promise<void> {
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal: abortSignal,
  });
  if (!response.ok || !response.body) {
    onError();
    return;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split('\n\n');
      buffer = parts.pop() || '';

      for (const part of parts) {
        const lines = part.split('\n');
        let eventType = '';
        let dataStr = '';
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            eventType = line.slice(7);
          } else if (line.startsWith('data: ')) {
            dataStr = line.slice(6);
          }
        }
        if (!dataStr || dataStr.startsWith(': keepalive')) continue;
        try {
          const data = JSON.parse(dataStr);
          if (eventType === 'notification') {
            onNotification(data);
          } else if (eventType === 'unread_count') {
            onUnreadCount(data.count);
          }
        } catch {
          // ignore parse errors
        }
      }
    }
  } catch {
    // connection closed or aborted
  } finally {
    reader.releaseLock();
  }
}

export function useSSE() {
  const { session, addNotification, setUnreadCount } = useAppStore();
  const abortRef = useRef<AbortController | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!session?.accessToken) return;

    const url = apiUrl('/events');
    const token = session.accessToken;

    async function connect() {
      abortRef.current?.abort();
      abortRef.current = new AbortController();

      try {
        await readSSEStream(
          url,
          token,
          (data) => addNotification(data),
          (count) => setUnreadCount(count),
          () => {
            reconnectTimeoutRef.current = setTimeout(connect, SSE_RECONNECT_DELAY);
          },
          abortRef.current.signal,
        );
      } catch {
        // stream ended or was aborted — reconnect if not intentional
        if (!abortRef.current?.signal.aborted) {
          reconnectTimeoutRef.current = setTimeout(connect, SSE_RECONNECT_DELAY);
        }
      }
    }

    connect();

    return () => {
      abortRef.current?.abort();
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [session?.accessToken, addNotification, setUnreadCount]);
}
