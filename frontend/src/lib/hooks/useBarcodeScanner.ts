'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Keyboard-wedge barcode scanner detection hook.
 *
 * USB barcode scanners typically:
 *   - Type characters at < 30ms intervals
 *   - Send a trailing Enter / Return key
 *
 * Human typing is typically > 100ms between keystrokes.
 *
 * This hook listens for the fast-typing pattern and calls `onBarcode`
 * with the captured barcode string when one is detected.
 */
export function useBarcodeScanner(
  onBarcode: (barcode: string) => void,
  options?: { charThresholdMs?: number; resetAfterMs?: number },
): { isScanning: boolean } {
  const {
    charThresholdMs = 40,
    resetAfterMs = 200,
  } = options ?? {};

  const bufferRef = useRef<string[]>([]);
  const lastTimeRef = useRef<number>(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isScanningRef = useRef(false);
  const [isScanning, setIsScanning] = useState(false);
  const onBarcodeRef = useRef(onBarcode);

  // Keep callback ref fresh
  useEffect(() => {
    onBarcodeRef.current = onBarcode;
  }, [onBarcode]);

  const reset = useCallback(() => {
    bufferRef.current = [];
    isScanningRef.current = false;
    setIsScanning(false);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const now = performance.now();
      const elapsed = now - lastTimeRef.current;

      // Ignore modifier-only keys
      if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') {
        lastTimeRef.current = now;
        return;
      }

      // ── Scanner detection: fast chars (< threshold) in sequence ──
      if (isScanningRef.current || (elapsed < charThresholdMs && elapsed > 0)) {
        if (!isScanningRef.current) {
          isScanningRef.current = true;
          setIsScanning(true);
        }
        lastTimeRef.current = now;

        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();

          const barcode = bufferRef.current.join('');
          if (barcode.length >= 3) {
            onBarcodeRef.current(barcode);
          }
          reset();
          return;
        }

        // Accept any printable key as part of the barcode
        if (e.key.length === 1) {
          bufferRef.current.push(e.key);
        } else {
          // Non-printable key during scan — abort
          reset();
          return;
        }

        // Safety timeout — if no Enter within window, reset
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => {
          reset();
        }, resetAfterMs);

        return;
      }

      // ── Human typing detection: slow keystroke resets buffer ──
      if (elapsed > charThresholdMs && elapsed < 2000) {
        reset();
      }

      // Track time for next key comparison
      lastTimeRef.current = now;
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      reset();
    };
  }, [charThresholdMs, resetAfterMs, reset]);

  return { isScanning };
}
