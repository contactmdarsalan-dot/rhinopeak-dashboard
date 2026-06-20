'use client';

import { useMemo } from 'react';
import { BrainCircuit, Building2, Tag, Package, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/Primitives';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { uiText } from '@/lib/i18n';
import type { AiVendorMatch } from '@/lib/domain';
import { useAppStore } from '@/lib/store';

interface ItemInfo {
  name: string;
  quantity: number;
  lineTotal: number;
}

interface AIEnhancementPanelProps {
  vendorMatch?: AiVendorMatch | null;
  aiCategory?: string | null;
  /** Map of item index -> matched product info from AI */
  itemMatches?: Record<number, { matchedProductId: string | null; matchedProductName: string | null; matchConfidence: 'high' | 'medium' | 'low' | null }>;
  /** Original bill items for display alongside matches */
  items?: ItemInfo[];
  loading?: boolean;
  parsed?: boolean;
  onReParse?: () => void;
  error?: string | null;
}

function ConfidenceBadge({ confidence }: { confidence: 'high' | 'medium' | 'low' | null }) {
  if (!confidence) return null;
  const map = {
    high: { variant: 'success' as const, label: 'High' },
    medium: { variant: 'warning' as const, label: 'Medium' },
    low: { variant: 'danger' as const, label: 'Low' },
  };
  const { variant, label } = map[confidence];
  return <Badge tone={variant}>{label}</Badge>;
}

function VendorMatchCard({ match }: { match: AiVendorMatch }) {
  const language = useAppStore((state) => state.settings.language);
  const tx = (v: string) => uiText(language, v);
  return (
    <div className="flex items-start gap-3 rounded-lg border border-accent/20 bg-accent/5 p-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10">
        <Building2 size={16} className="text-accent" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">
            {match.matchedName || tx('Unknown')}
          </span>
          <ConfidenceBadge confidence={match.matchedId ? 'high' : 'low'} />
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {match.matchedType !== 'none'
            ? `${tx('Matched as')}: ${tx(match.matchedType === 'supplier' ? 'Supplier' : 'Customer')}`
            : tx('No match found in records')}
        </p>
      </div>
    </div>
  );
}

function CategoryMatchCard({ category }: { category: string }) {
  const language = useAppStore((state) => state.settings.language);
  const tx = (v: string) => uiText(language, v);
  return (
    <div className="flex items-start gap-3 rounded-lg border border-info/20 bg-info/5 p-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-info/10">
        <Tag size={16} className="text-info" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">{category || tx('Uncategorized')}</span>
          <ConfidenceBadge confidence={category ? 'medium' : 'low'} />
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">{tx('AI suggested expense category')}</p>
      </div>
    </div>
  );
}

function ItemMatchCard({
  item, match, index: idx,
}: {
  item: { name: string; quantity: number; lineTotal: number };
  match: { matchedProductId: string | null; matchedProductName: string | null; matchConfidence: 'high' | 'medium' | 'low' | null } | undefined;
  index: number;
}) {
  const language = useAppStore((state) => state.settings.language);
  const tx = (v: string) => uiText(language, v);
  const hasMatch = match?.matchedProductId;
  return (
    <div className={cn(
      'flex items-center justify-between gap-3 rounded-lg border p-3',
      hasMatch ? 'border-accent/20 bg-accent/5' : 'border-border bg-card-hover',
    )}>
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
          hasMatch ? 'bg-accent/10' : 'bg-muted',
        )}>
          <Package size={14} className={hasMatch ? 'text-accent' : 'text-muted-foreground'} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-foreground truncate">
              {item.name || tx('Unnamed item')}
            </span>
            {match?.matchConfidence && <ConfidenceBadge confidence={match.matchConfidence} />}
          </div>
          <p className="text-xs text-muted-foreground">
            {match?.matchedProductName
              ? `${tx('Matched product')}: ${match.matchedProductName}`
              : tx('No product match')}
          </p>
        </div>
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm font-semibold text-foreground">{item.lineTotal.toFixed(2)}</p>
        <p className="text-xs text-muted-foreground">x{item.quantity}</p>
      </div>
    </div>
  );
}

export function AIEnhancementPanel({
  vendorMatch, aiCategory, itemMatches, items, loading = false, parsed = false, onReParse, error = null,
}: AIEnhancementPanelProps) {
  const language = useAppStore((state) => state.settings.language);
  const tx = (v: string) => uiText(language, v);
  const itemMatchCount = useMemo(() => {
    if (!itemMatches) return 0;
    return Object.values(itemMatches).filter((m) => m?.matchedProductId).length;
  }, [itemMatches]);

  return (
    <Card className="border-accent/30 shadow-[0_0_15px_var(--accent-glow)]">
      <CardHeader className="flex-row items-center justify-between gap-3 border-b px-5 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10">
            <BrainCircuit size={16} className="text-accent" />
          </div>
          <div>
            <CardTitle className="text-sm font-semibold">{tx('AI Enhancement')}</CardTitle>
            <p className="text-xs text-muted-foreground">{tx('Powered by KaroBrain \u2014 gemma4:12b')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {parsed && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <CheckCircle2 size={16} className="text-success" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">{tx('AI enhancement completed')}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          {onReParse && (
            <button
              onClick={onReParse}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card-hover px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent/10 disabled:opacity-50"
            >
              <Sparkles size={12} />
              {loading ? tx('Enhancing...') : tx('Re-parse with AI')}
            </button>
          )}
        </div>
      </CardHeader>
      <CardContent className="grid gap-4 p-4">
        {error && (
          <div className="flex items-center gap-3 rounded-lg border border-destructive/20 bg-destructive/10 p-3">
            <AlertCircle size={16} className="shrink-0 text-destructive" />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}
        {loading && (
          <div className="flex items-center justify-center gap-3 py-6">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-t-transparent" />
            <span className="text-sm text-muted-foreground">{tx('AI is analyzing the bill...')}</span>
          </div>
        )}
        {!loading && !parsed && !error && (
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <Sparkles size={24} className="text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">
              {tx('Click "Re-parse with AI" to enhance this bill with vendor matching, category suggestions, and product identification.')}
            </p>
          </div>
        )}
        {!loading && parsed && (
          <div className="grid gap-4">
            {vendorMatch && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{tx('Vendor Match')}</p>
                <VendorMatchCard match={vendorMatch} />
              </div>
            )}
            {aiCategory !== undefined && aiCategory !== null && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{tx('Category Suggestion')}</p>
                <CategoryMatchCard category={aiCategory} />
              </div>
            )}
            {itemMatches && Object.keys(itemMatches).length > 0 && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{tx('Product Matches')}</p>
                  <span className="text-xs text-muted-foreground">{itemMatchCount}/{Object.keys(itemMatches).length} {tx('matched')}</span>
                </div>
                <div className="grid gap-2">
                  {Object.entries(itemMatches).map(([idx, match]) => {
                    const itemIndex = Number(idx);
                    const billItem = items?.[itemIndex];
                    return (
                      <ItemMatchCard
                        key={idx}
                        item={{
                          name: billItem?.name || '',
                          quantity: billItem?.quantity || 0,
                          lineTotal: billItem?.lineTotal || 0,
                        }}
                        match={match}
                        index={itemIndex}
                      />
                    );
                  })}
                </div>
              </div>
            )}
            {!vendorMatch && !aiCategory && (!itemMatches || Object.keys(itemMatches).length === 0) && (
              <div className="flex flex-col items-center gap-2 py-3 text-center">
                <AlertCircle size={16} className="text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">{tx('AI did not find any enhancements for this bill.')}</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
