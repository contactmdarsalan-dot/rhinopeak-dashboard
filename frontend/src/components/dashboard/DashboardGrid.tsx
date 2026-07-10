'use client';

import { useState, useCallback, useEffect } from 'react';
import GridLayout, { type Layout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { Settings2, Save, Check, Plus, X, GripVertical, LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export interface GridWidget {
  id: string;
  component: React.ReactNode;
  defaultW: number;
  defaultH: number;
  title: string;
}

interface DashboardGridProps {
  widgets: GridWidget[];
  onLayoutSave?: (layout: Array<{ i: string; x: number; y: number; w: number; h: number }>) => void;
  savedLayout?: Array<{ i: string; x: number; y: number; w: number; h: number }>;
  rowHeight?: number;
}

export function DashboardGrid({ widgets, onLayoutSave, savedLayout, rowHeight = 140 }: DashboardGridProps) {
  const [editing, setEditing] = useState(false);
  const [layout, setLayout] = useState<Array<{ i: string; x: number; y: number; w: number; h: number }>>(() => {
    if (savedLayout && savedLayout.length > 0) return savedLayout;
    return widgets.map((w, i) => ({
      i: w.id,
      x: (i * 4) % 12,
      y: Math.floor((i * 4) / 12),
      w: w.defaultW,
      h: w.defaultH,
    }));
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (savedLayout && savedLayout.length > 0) {
      setLayout(savedLayout);
    }
  }, [savedLayout]);

  const handleLayoutChange = useCallback((newLayout: Layout) => {
    setLayout(Array.from(newLayout));
  }, []);

  const handleSave = useCallback(() => {
    setSaving(true);
    if (onLayoutSave) onLayoutSave(layout);
    setTimeout(() => { setSaving(false); setEditing(false); }, 300);
  }, [layout, onLayoutSave]);

  if (widgets.length === 0) {
    return (
      <Card className="shadow-sm">
        <CardContent className="p-12 text-center">
          <LayoutDashboard size={32} className="mx-auto mb-3 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Your dashboard is empty</p>
        </CardContent>
      </Card>
    );
  }

  const gridLayout = layout.filter((l) => widgets.some((w) => w.id === l.i));

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex items-center justify-end gap-2">
        {editing ? (
          <>
            <Button variant="outline" size="sm" className="h-8" onClick={() => setEditing(false)}>
              <X size={14} className="mr-1" /> Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              className="h-8 bg-indigo-600 hover:bg-indigo-700 text-white"
              onClick={handleSave}
              disabled={saving}
            >
              <Save size={14} className="mr-1" /> Save Layout
            </Button>
          </>
        ) : (
          <Button variant="outline" size="sm" className="h-8" onClick={() => setEditing(true)}>
            <Settings2 size={14} className="mr-1" /> Customize
          </Button>
        )}
      </div>

      {/* Grid */}
      <div className={editing ? 'bg-indigo-50/30 rounded-xl p-3 border-2 border-dashed border-indigo-200 -mx-1' : ''}>
        {editing ? (
          <GridLayout
            className="layout"
            layout={gridLayout}
            width={1200}
            gridConfig={{
              cols: 12,
              rowHeight,
              margin: [12, 12] as const,
              containerPadding: [4, 4],
              maxRows: Infinity,
            }}
            dragConfig={{
              enabled: true,
              handle: '.drag-handle',
            }}
            resizeConfig={{
              enabled: true,
            }}
            onLayoutChange={handleLayoutChange}
          >
            {widgets.map((w) => {
              const item = layout.find((l) => l.i === w.id);
              return (
                <div key={w.id} className="relative group">
                  {editing && (
                    <div className="drag-handle absolute -top-2 -left-2 z-20 w-5 h-5 rounded-full bg-indigo-500 text-white flex items-center justify-center cursor-grab shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                      <GripVertical size={10} />
                    </div>
                  )}
                  <div className="h-full overflow-hidden rounded-xl bg-card border border-[var(--border-subtle)] shadow-sm">
                    {w.component}
                  </div>
                </div>
              );
            })}
          </GridLayout>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {widgets.map((w) => (
              <div key={w.id} className={w.defaultW >= 6 ? 'lg:col-span-2 xl:col-span-2' : w.defaultW >= 4 ? 'lg:col-span-2 xl:col-span-1' : ''}>
                {w.component}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
