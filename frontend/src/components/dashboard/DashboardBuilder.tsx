'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import GridLayout, { type Layout } from 'react-grid-layout';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Settings2, Plus, X, GripVertical, Maximize2, Pin, EyeOff,
  Save, RotateCcw, LayoutGrid, Check, Loader2, Copy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { WIDGET_REGISTRY, type WidgetDefinition, getWidgetDef } from '@/lib/widgetRegistry';

// ── Widget renderer ──────────────────────────────────────────────────────────

export interface WidgetComponentProps {
  widgetId: string;
  onRemove?: () => void;
  onResize?: (size: 'small' | 'medium' | 'large' | 'full') => void;
  editMode?: boolean;
}

const WIDGET_COMPONENTS: Record<string, React.ComponentType<WidgetComponentProps>> = {};

export function registerWidgetComponent(id: string, component: React.ComponentType<WidgetComponentProps>) {
  WIDGET_COMPONENTS[id] = component;
}

function WidgetRenderer({ widgetId, editMode, onRemove }: WidgetComponentProps) {
  const Comp = WIDGET_COMPONENTS[widgetId];
  if (!Comp) {
    return (
      <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
        Widget &ldquo;{widgetId}&rdquo; not found
      </div>
    );
  }
  return <Comp widgetId={widgetId} editMode={editMode} onRemove={onRemove} />;
}

// ── Grid item wrapper ────────────────────────────────────────────────────────

function WidgetWrapper({
  widgetId,
  editMode,
  onRemove,
  onPin,
  onHide,
  onResize,
  pinned,
}: WidgetComponentProps & { pinned?: boolean; onPin?: () => void; onHide?: () => void; onResize?: (size: 'small' | 'medium' | 'large' | 'full') => void }) {
  const def = getWidgetDef(widgetId);
  const [resizing, setResizing] = useState(false);

  if (!def) return null;

  return (
    <div className="relative group h-full">
      {editMode && (
        <div className="absolute inset-0 z-10 rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50/30 pointer-events-none" />
      )}
      <div className="h-full overflow-hidden rounded-xl bg-card border border-[var(--border-subtle)] shadow-sm">
        {/* Widget header in edit mode */}
        {editMode && (
          <div className="flex items-center justify-between px-3 py-1.5 bg-indigo-50 border-b border-indigo-100 text-xs">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <GripVertical size={12} className="text-indigo-400 cursor-grab" />
              <span className="font-medium text-indigo-700 truncate">{def.title}</span>
            </div>
            <div className="flex items-center gap-0.5">
              {def.sizes.length > 1 && (
                <button
                  onClick={() => {
                    setResizing(true);
                    const sizes = def.sizes;
                    const idx = sizes.indexOf(resizing ? def.defaultSize : sizes[Math.min(sizes.indexOf(def.defaultSize) + 1, sizes.length - 1)]);
                    const nextSize = sizes[(idx + 1) % sizes.length];
                    onResize?.(nextSize);
                    setTimeout(() => setResizing(false), 500);
                  }}
                  className="p-1 rounded hover:bg-indigo-100 text-indigo-500"
                  title="Resize"
                >
                  <Maximize2 size={11} />
                </button>
              )}
              <button
                onClick={onPin}
                className={`p-1 rounded hover:bg-indigo-100 ${pinned ? 'text-indigo-600' : 'text-indigo-400'}`}
                title={pinned ? 'Unpin' : 'Pin'}
              >
                <Pin size={11} />
              </button>
              <button
                onClick={onHide}
                className="p-1 rounded hover:bg-indigo-100 text-indigo-400"
                title="Hide"
              >
                <EyeOff size={11} />
              </button>
              <button
                onClick={onRemove}
                className="p-1 rounded hover:bg-red-100 text-red-500"
                title="Remove"
              >
                <X size={11} />
              </button>
            </div>
          </div>
        )}
        <div className={editMode ? 'p-2' : ''}>
          <WidgetRenderer widgetId={widgetId} editMode={editMode} onRemove={onRemove} />
        </div>
      </div>
    </div>
  );
}

// ── Widget Picker ────────────────────────────────────────────────────────────

function WidgetPicker({
  availableWidgets,
  onAdd,
  onClose,
}: {
  availableWidgets: WidgetDefinition[];
  onAdd: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-lg max-h-[70vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <LayoutGrid size={16} className="text-indigo-600" />
            <span className="font-semibold text-sm">Add Widget</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100">
            <X size={16} />
          </button>
        </div>
        <div className="p-3 space-y-1 overflow-y-auto max-h-[55vh]">
          {availableWidgets.map((w) => (
            <button
              key={w.id}
              onClick={() => { onAdd(w.id); onClose(); }}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-indigo-50 border border-transparent hover:border-indigo-100 transition-all text-left"
            >
              <div className="w-9 h-9 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 flex-shrink-0">
                <w.icon size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium">{w.title}</div>
                <div className="text-xs text-muted-foreground truncate">{w.description}</div>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground flex-shrink-0">
                {w.sizes.map((s) => (
                  <span key={s} className="px-1.5 py-0.5 rounded bg-gray-100 capitalize">{s[0]}</span>
                ))}
              </div>
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ── Layout Item ──────────────────────────────────────────────────────────────

export interface LayoutItem {
  widgetId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pinned?: boolean;
  hidden?: boolean;
}

export interface DashboardLayout {
  id: string;
  name: string;
  role: string;
  isDefault: boolean;
  widgets: LayoutItem[];
}

// ── Dashboard Builder ────────────────────────────────────────────────────────

interface DashboardBuilderProps {
  initialLayout?: DashboardLayout;
  industrySlug?: string;
  onLayoutChange?: (layout: DashboardLayout) => void;
  allowedWidgets?: string[];
}

export function DashboardBuilder({
  initialLayout,
  industrySlug = '*',
  onLayoutChange,
  allowedWidgets,
}: DashboardBuilderProps) {
  const [editMode, setEditMode] = useState(false);
  const [showWidgetPicker, setShowWidgetPicker] = useState(false);
  const [layout, setLayout] = useState<LayoutItem[]>(initialLayout?.widgets || []);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (initialLayout?.widgets) {
      setLayout(initialLayout.widgets);
    }
  }, [initialLayout]);

  const availableWidgets = useMemo(() => {
    let widgets = WIDGET_REGISTRY.filter(
      (w) => w.industries.includes('*') || w.industries.includes(industrySlug)
    );
    if (allowedWidgets) {
      widgets = widgets.filter((w) => allowedWidgets.includes(w.id));
    }
    // Filter out already added
    const addedIds = new Set(layout.map((l) => l.widgetId));
    return widgets.filter((w) => !addedIds.has(w.id));
  }, [industrySlug, layout, allowedWidgets]);

  const handleAdd = useCallback((widgetId: string) => {
    const def = getWidgetDef(widgetId);
    if (!def) return;
    const cols = 12;
    const itemWidth = def.minW;
    setLayout((prev) => [
      ...prev,
      {
        widgetId,
        x: (prev.length * itemWidth) % (cols - itemWidth),
        y: Infinity,
        w: itemWidth,
        h: def.minH,
        pinned: false,
        hidden: false,
      },
    ]);
  }, []);

  const handleRemove = useCallback((widgetId: string) => {
    setLayout((prev) => prev.filter((l) => l.widgetId !== widgetId));
  }, []);

  const handlePin = useCallback((widgetId: string) => {
    setLayout((prev) => prev.map((l) => l.widgetId === widgetId ? { ...l, pinned: !l.pinned } : l));
  }, []);

  const handleHide = useCallback((widgetId: string) => {
    setLayout((prev) => prev.map((l) => l.widgetId === widgetId ? { ...l, hidden: !l.hidden } : l));
  }, []);

  const handleResize = useCallback((widgetId: string, size: 'small' | 'medium' | 'large' | 'full') => {
    const sizeMap = { small: { w: 2, h: 2 }, medium: { w: 3, h: 3 }, large: { w: 6, h: 4 }, full: { w: 12, h: 4 } };
    const dims = sizeMap[size];
    setLayout((prev) => prev.map((l) => l.widgetId === widgetId ? { ...l, w: dims.w, h: dims.h } : l));
  }, []);

  const handleGridChange = useCallback((newLayout: Layout) => {
    setLayout((prev) => prev.map((l) => {
      const found = newLayout.find((nl) => nl.i === l.widgetId);
      return found ? { ...l, x: found.x, y: found.y, w: found.w, h: found.h } : l;
    }));
  }, []);

  const handleSave = useCallback(() => {
    setSaving(true);
    const payload: DashboardLayout = {
      id: initialLayout?.id || 'default',
      name: initialLayout?.name || 'My Dashboard',
      role: initialLayout?.role || 'owner',
      isDefault: initialLayout?.isDefault ?? true,
      widgets: layout,
    };
    // Dispatch to parent or save to backend
    if (onLayoutChange) {
      onLayoutChange(payload);
    }
    // Also try backend save
    import('@/lib/api').then(({ request }) => {
      request('/dashboard/layouts', {
        method: 'POST',
        body: JSON.stringify(payload),
      }).then(() => {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }).catch(() => {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }).finally(() => setSaving(false));
    });
  }, [layout, initialLayout, onLayoutChange]);

  const visibleLayout = layout.filter((l) => !l.hidden || editMode);
  const gridLayout = visibleLayout.map((l) => ({
    i: l.widgetId,
    x: l.x,
    y: l.y,
    w: l.w,
    h: l.h,
    static: l.pinned && !editMode,
  }));

  const rowHeight = 120;

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {editMode ? (
            <>
              <Button
                variant="default"
                size="sm"
                className="bg-indigo-600 hover:bg-indigo-700 text-white h-8"
                onClick={() => setShowWidgetPicker(true)}
              >
                <Plus size={14} className="mr-1" /> Add Widget
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? <Loader2 size={14} className="mr-1 animate-spin" /> : saved ? <Check size={14} className="mr-1" /> : <Save size={14} className="mr-1" />}
                {saved ? 'Saved' : 'Save Layout'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8"
                onClick={() => setEditMode(false)}
              >
                <Check size={14} className="mr-1" /> Done
              </Button>
            </>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="h-8"
              onClick={() => setEditMode(true)}
            >
              <Settings2 size={14} className="mr-1" /> Customize
            </Button>
          )}
        </div>
        {layout.filter((l) => l.hidden).length > 0 && !editMode && (
          <span className="text-[11px] text-muted-foreground">
            {layout.filter((l) => l.hidden).length} hidden widgets
          </span>
        )}
      </div>

      {/* Grid */}
      {visibleLayout.length === 0 ? (
        <Card className="shadow-sm">
          <CardContent className="p-12 text-center">
            <LayoutDashboard size={32} className="mx-auto mb-3 text-muted-foreground" />
            <p className="text-sm text-muted-foreground mb-4">Your dashboard is empty</p>
            <Button onClick={() => { setEditMode(true); setShowWidgetPicker(true); }}>
              <Plus size={14} className="mr-1" /> Add Widgets
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className={editMode ? 'bg-indigo-50/30 rounded-xl p-2 border-2 border-dashed border-indigo-200' : ''}>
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
              enabled: editMode,
              handle: '.cursor-grab',
            }}
            resizeConfig={{
              enabled: editMode,
            }}
            onLayoutChange={handleGridChange}
          >
            {visibleLayout.map((item) => (
              <div key={item.widgetId}>
                <WidgetWrapper
                  widgetId={item.widgetId}
                  editMode={editMode}
                  pinned={item.pinned}
                  onRemove={() => handleRemove(item.widgetId)}
                  onPin={() => handlePin(item.widgetId)}
                  onHide={() => handleHide(item.widgetId)}
                  onResize={(size) => handleResize(item.widgetId, size)}
                />
              </div>
            ))}
          </GridLayout>
        </div>
      )}

      {/* Widget Picker Modal */}
      <AnimatePresence>
        {showWidgetPicker && (
          <WidgetPicker
            availableWidgets={availableWidgets}
            onAdd={handleAdd}
            onClose={() => setShowWidgetPicker(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
