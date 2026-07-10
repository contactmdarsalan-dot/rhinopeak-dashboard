'use client';

import { useState } from 'react';
import { X, FileText, Download, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FileItem {
  id: string;
  name: string;
  urlPath?: string;
  mimeType?: string;
  size?: number;
  createdAt?: string;
}

interface FilePreviewProps {
  file: FileItem;
  onClose: () => void;
  onDelete?: (id: string) => void;
}

function formatSize(bytes?: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FilePreview({ file, onClose, onDelete }: FilePreviewProps) {
  const isImage = file.mimeType?.startsWith('image/');
  const isPdf = file.mimeType === 'application/pdf';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="relative max-h-[90vh] max-w-[90vw] rounded-2xl bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-700 px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <FileText size={18} className="flex-shrink-0 text-zinc-400" />
            <span className="text-sm font-medium truncate">{file.name}</span>
            {file.size && (
              <span className="text-xs text-zinc-400 flex-shrink-0">{formatSize(file.size)}</span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {onDelete && (
              <Button variant="ghost" size="sm" onClick={() => { onDelete(file.id); onClose(); }}>
                <Trash2 size={16} className="text-red-500" />
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X size={18} />
            </Button>
          </div>
        </div>

        <div className="overflow-auto p-4">
          {isImage ? (
            <img
              src={file.urlPath || ''}
              alt={file.name}
              className="max-h-[70vh] w-auto rounded-lg object-contain"
            />
          ) : isPdf ? (
            <iframe
              src={file.urlPath || ''}
              title={file.name}
              className="h-[70vh] w-full max-w-3xl rounded-lg"
            />
          ) : (
            <div className="flex flex-col items-center justify-center py-12">
              <FileText size={48} className="text-zinc-300 dark:text-zinc-600 mb-4" />
              <p className="text-sm text-zinc-500 mb-4">Preview not available for this file type.</p>
              {file.urlPath && (
                <a
                  href={file.urlPath}
                  download={file.name}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
                >
                  <Download size={16} />
                  Download
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
