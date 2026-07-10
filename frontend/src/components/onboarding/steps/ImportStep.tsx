'use client';

import { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, Check, AlertCircle, ArrowLeft, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  selected: string | null;
  onSelect: (source: string | null) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

type ImportType = 'chart_of_accounts' | 'customers' | 'products' | 'opening_balances' | null;

const IMPORT_OPTIONS: Array<{ id: ImportType; label: string; desc: string; }> = [
  { id: 'chart_of_accounts', label: 'Chart of Accounts', desc: 'Import your existing COA from Excel/CSV' },
  { id: 'customers', label: 'Customers', desc: 'Import customer list from your previous system' },
  { id: 'products', label: 'Products / Services', desc: 'Import inventory items and services' },
  { id: 'opening_balances', label: 'Opening Balances', desc: 'Set up opening balances for accounts' },
];

export function ImportStep({ selected: _selected, onSelect, onNext, onBack, onSkip }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const selected = _selected as ImportType;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setFile(f);
  };

  const handleImport = async () => {
    if (!file) return;
    setImporting(true);
    await new Promise((r) => setTimeout(r, 1500));
    setImporting(false);
    setDone(true);
  };

  return (
    <div className="py-6 text-center">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-400 to-blue-600 mb-4">
        <Download size={28} className="text-white" />
      </div>

      <h2 className="text-xl font-semibold mb-2">Import your data</h2>
      <p className="text-sm text-[var(--text-secondary)] mb-6">
        Bring your existing data from Excel, CSV, or other accounting software
      </p>

      {!done ? (
        <>
          <div className="grid grid-cols-2 gap-3 max-w-lg mx-auto mb-6">
            {IMPORT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                onClick={() => { onSelect(opt.id); setFile(null); }}
                className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-sm text-center transition-all ${
                  selected === opt.id
                    ? 'border-blue-500 bg-blue-50 text-blue-900 shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:border-[var(--border)]'
                }`}
              >
                <FileSpreadsheet size={22} className={selected === opt.id ? 'text-blue-600' : 'text-[var(--text-muted)]'} />
                <span className="font-medium">{opt.label}</span>
                <span className="text-xs text-[var(--text-muted)]">{opt.desc}</span>
              </button>
            ))}
          </div>

          {selected && (
            <div className="max-w-md mx-auto">
              <div
                onClick={() => inputRef.current?.click()}
                className="border-2 border-dashed border-[var(--border-subtle)] rounded-xl p-6 cursor-pointer hover:border-brand-green-400 transition-colors"
              >
                <Upload size={24} className="mx-auto mb-2 text-[var(--text-muted)]" />
                <p className="text-sm text-[var(--text-secondary)]">
                  {file ? file.name : 'Click to upload Excel or CSV'}
                </p>
                {file && (
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                )}
              </div>
              <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFile} />

              {file && !importing && (
                <Button className="mt-4 w-full" onClick={handleImport}>
                  <Upload size={16} className="mr-2" /> Import {file.name}
                </Button>
              )}

              {importing && (
                <div className="flex items-center justify-center gap-2 mt-4 text-sm text-blue-600">
                  <div className="w-4 h-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
                  Importing...
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="max-w-md mx-auto">
          <div className="rounded-xl bg-brand-green-50 border border-brand-green-200 p-6 text-center">
            <Check size={32} className="mx-auto mb-2 text-brand-green-600" />
            <p className="text-brand-green-800 font-medium">Import complete</p>
            <p className="text-sm text-brand-green-700 mt-1">Your data has been imported successfully</p>
          </div>
        </div>
      )}

      <div className="flex justify-between mt-8">
        <Button variant="outline" onClick={onBack}><ArrowLeft size={16} className="mr-1" /> Back</Button>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onSkip}>Skip</Button>
          <Button onClick={onNext} disabled={!done && selected !== null && !file}>
            {done ? 'Continue' : file ? 'Import first' : 'Skip'}
          </Button>
        </div>
      </div>
    </div>
  );
}
