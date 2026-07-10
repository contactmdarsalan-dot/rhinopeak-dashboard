'use client';

import { useState, useEffect, useCallback } from 'react';
import { PageShell } from '@/components/ui/PageShell';
import { FileUploader } from '@/components/files/FileUploader';
import { FilePreview } from '@/components/files/FilePreview';
import { Button } from '@/components/ui/button';
import { uploadDocument, listDocuments, deleteDocument } from '@/lib/api';
import { FileText, Image, Loader2, Trash2, Download } from 'lucide-react';

interface DocumentItem {
  id: string;
  name: string;
  urlPath?: string;
  mimeType?: string;
  size?: number;
  createdAt?: string;
}

function formatSize(bytes?: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const FILE_TYPE = ['image/*', '.pdf', '.doc', '.docx', '.csv', '.txt', '.xls', '.xlsx'];

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewFile, setPreviewFile] = useState<DocumentItem | null>(null);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const response = await listDocuments();
      setDocuments(response.documents);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleUpload = async (file: File) => {
    await uploadDocument(file);
    await fetchDocuments();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this document?')) return;
    try {
      await deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    } catch {
      // silently fail
    }
  };

  return (
    <PageShell title="Documents" subtitle="Upload, view, and manage business documents.">
      <div className="space-y-6">
        <FileUploader onUpload={handleUpload} accept={FILE_TYPE.join(',')} label="Click to upload a document" />

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--text-muted)]" />
          </div>
        ) : documents.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-12 text-center">
            <FileText className="mx-auto mb-3 h-10 w-10 text-[var(--text-muted)]" />
            <p className="text-sm text-[var(--text-muted)]">No documents uploaded.</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">Upload bill images or receipts from mobile camera.</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {documents.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setPreviewFile(doc)}
                className="group relative flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-page)] p-4 text-left transition-all hover:border-[var(--accent)] hover:shadow-sm"
              >
                <Image className="mt-0.5 h-8 w-8 flex-shrink-0 text-[var(--text-muted)]" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{doc.name}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {formatSize(doc.size)} &middot; {doc.mimeType || 'Unknown'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); handleDelete(doc.id); }}
                  className="absolute right-2 top-2 rounded-lg p-1.5 text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[var(--surface-muted)] hover:text-[var(--danger-text)]"
                >
                  <Trash2 size={14} />
                </button>
              </button>
            ))}
          </div>
        )}
      </div>

      {previewFile && (
        <FilePreview
          file={previewFile}
          onClose={() => setPreviewFile(null)}
          onDelete={handleDelete}
        />
      )}
    </PageShell>
  );
}
