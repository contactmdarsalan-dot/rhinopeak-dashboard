'use client';

import { useState } from 'react';
import { PageShell } from '@/components/ui/PageShell';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/lib/store';
import { Palette, Image } from 'lucide-react';

const THEME_COLORS = [
  { value: '#1B4FD8', label: 'Blue' },
  { value: '#059669', label: 'Emerald' },
  { value: '#7C3AED', label: 'Violet' },
  { value: '#DC2626', label: 'Red' },
  { value: '#D97706', label: 'Amber' },
  { value: '#0891B2', label: 'Cyan' },
];

export default function AppearanceSettingsPage() {
  const [accentColor, setAccentColor] = useState('#1B4FD8');
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  return (
    <PageShell title="Appearance" subtitle="Customize your workspace branding and theme.">
      <div className="space-y-8">
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Image size={20} className="text-[var(--accent)]" />
            <h3 className="text-lg font-medium">Workspace Logo</h3>
          </div>
          <div className="flex items-start gap-6">
            <div className="flex-shrink-0 w-24 h-24 rounded-xl border-2 border-dashed border-[var(--border-subtle)] flex items-center justify-center overflow-hidden bg-[var(--surface-muted)]">
              {logoPreview ? (
                <img src={logoPreview} alt="Logo preview" className="w-full h-full object-contain" />
              ) : (
                <Image size={28} className="text-[var(--text-muted)]" />
              )}
            </div>
            <div className="space-y-2">
              <p className="text-sm text-[var(--text-secondary)]">Upload your business logo. Recommended size: 200x200px, max 2MB.</p>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (ev) => setLogoPreview(ev.target?.result as string);
                    reader.readAsDataURL(file);
                  }
                }}
                className="block text-sm text-[var(--text-muted)] file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-[var(--accent)] file:text-white hover:file:opacity-90"
              />
            </div>
          </div>
        </section>

        <hr className="border-[var(--border-subtle)]" />

        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Palette size={20} className="text-[var(--accent)]" />
            <h3 className="text-lg font-medium">Accent Color</h3>
          </div>
          <div className="flex flex-wrap gap-3">
            {THEME_COLORS.map((color) => (
              <button
                key={color.value}
                type="button"
                onClick={() => setAccentColor(color.value)}
                className={`w-10 h-10 rounded-xl border-2 transition-all ${
                  accentColor === color.value ? 'border-[var(--text-primary)] scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: color.value }}
                title={color.label}
              />
            ))}
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="custom-color" className="text-sm text-[var(--text-secondary)]">Custom:</label>
            <input
              id="custom-color"
              type="color"
              value={accentColor}
              onChange={(e) => setAccentColor(e.target.value)}
              className="w-10 h-10 rounded-xl cursor-pointer border border-[var(--border-subtle)]"
            />
            <span className="text-xs text-[var(--text-muted)] font-mono">{accentColor}</span>
          </div>
        </section>

        <hr className="border-[var(--border-subtle)]" />

        <div className="flex items-center gap-3">
          <Button>Save Appearance</Button>
          <Button variant="ghost" onClick={() => { setAccentColor('#1B4FD8'); setLogoPreview(null); }}>
            Reset to Default
          </Button>
        </div>
      </div>
    </PageShell>
  );
}
