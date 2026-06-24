'use client';
import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { sp, br, fs } from '@/lib/layout';

interface MoreDetailsPanelProps {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

export function MoreDetailsPanel({ title, children, defaultOpen = false }: MoreDetailsPanelProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div style={{
      border: '1px solid var(--border)', borderRadius: br.md, overflow: 'hidden',
      background: 'var(--bg-card)',
    }}>
      <button type="button" onClick={() => setOpen(!open)}
        style={{
          display: 'flex', alignItems: 'center', gap: sp.md, width: '100%', padding: `${sp.sm}px ${sp.md}px`,
          border: 'none', background: 'var(--bg-muted)', cursor: 'pointer',
          fontSize: fs.sm, fontWeight: 600, color: 'var(--text-secondary)',
        }}>
        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        {title}
      </button>
      {open && (
        <div style={{ padding: sp.md, display: 'flex', flexDirection: 'column', gap: sp.md }}>
          {children}
        </div>
      )}
    </div>
  );
}
