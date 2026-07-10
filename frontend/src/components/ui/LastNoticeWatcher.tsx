'use client';
import { useEffect, useRef } from 'react';
import { useAppStore } from '@/lib/store';

export function LastNoticeWatcher() {
  const lastNotice = useAppStore((s) => s.lastNotice);
  const addToast = useAppStore((s) => s.addToast);
  const prevRef = useRef(lastNotice);

  useEffect(() => {
    if (lastNotice && lastNotice !== prevRef.current) {
      const type =
        /error|failed|denied|required|not found|already/i.test(lastNotice) ? 'error'
        : /success|saved|added|updated|deleted|created|invited|recorded|generated|activated|welcome|workspace/i.test(lastNotice) ? 'success'
        : 'info';
      addToast({ type, message: lastNotice, duration: 5000 });
    }
    prevRef.current = lastNotice;
  }, [lastNotice, addToast]);

  return null;
}
