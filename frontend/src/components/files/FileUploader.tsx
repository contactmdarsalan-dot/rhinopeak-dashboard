'use client';

import { useState, useRef, useCallback } from 'react';
import { Upload, X, FileText, Image as ImageIcon, Loader2 } from 'lucide-react';

interface FileUploaderProps {
  onUpload: (file: File) => Promise<void>;
  accept?: string;
  maxSize?: number;
  label?: string;
}

export function FileUploader({
  onUpload,
  accept = 'image/*,.pdf,.doc,.docx,.csv',
  maxSize = 10 * 1024 * 1024,
  label = 'Upload file',
}: FileUploaderProps) {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setError('');
    if (file.size > maxSize) {
      setError(`File too large. Max size is ${Math.round(maxSize / (1024 * 1024))}MB.`);
      return;
    }
    setUploading(true);
    try {
      await onUpload(file);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }, [maxSize, onUpload]);

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const files = e.dataTransfer.files;
          if (files.length > 0) handleFile(files[0]);
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 transition-colors ${
          dragOver
            ? 'border-[var(--accent)] bg-[var(--accent)]/5'
            : 'border-[var(--border-subtle)] hover:border-[var(--accent)] hover:bg-[var(--surface-muted)]'
        }`}
      >
        {uploading ? (
          <Loader2 className="h-8 w-8 animate-spin text-[var(--accent)]" />
        ) : (
          <>
            <Upload className="mb-3 h-8 w-8 text-[var(--text-muted)]" />
            <p className="text-sm font-medium text-[var(--text-primary)]">{label}</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">or drag and drop</p>
          </>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          if (inputRef.current) inputRef.current.value = '';
        }}
      />

      {error && (
        <div className="mt-3 rounded-xl border border-[var(--danger-bg)] bg-[var(--danger-bg)] p-3 text-sm text-[var(--danger-text)]">
          {error}
        </div>
      )}
    </div>
  );
}
