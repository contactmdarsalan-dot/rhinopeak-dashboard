'use client';
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Check, Download, Puzzle, Search, X, Trash2, AlertCircle,
  Grid3X3, List, Star, Filter, ChevronDown, ChevronRight,
  Layers, Package, Plus, Zap, TrendingUp, Settings2,
} from 'lucide-react';
import { Button, Panel, Badge } from '@/components/ui/Primitives';
import { useAppStore } from '@/lib/store';
import {
  fetchAvailablePlugins,
  fetchInstalledPlugins,
  fetchIndustries,
  workspaceInstallPlugin,
  workspaceEnablePlugin,
  workspaceDisablePlugin,
  workspaceRemovePlugin,
} from '@/lib/api';
import type { IndustryDTO, PluginDefinitionDTO, InstalledPluginDTO } from '@/lib/api';

type ViewMode = 'grid' | 'list';
type FilterMode = 'all' | 'installed' | 'available' | 'active' | 'disabled';

export function PluginsMarketplacePage() {
  const { settings, businesses, refreshInstalledPlugins, installedPlugins } = useAppStore();
  const [industries, setIndustries] = useState<IndustryDTO[]>([]);
  const [allPlugins, setAllPlugins] = useState<PluginDefinitionDTO[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeIndustry, setActiveIndustry] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [showFeatures, setShowFeatures] = useState<string | null>(null);

  const businessIndustry = businesses[0]?.category?.toLowerCase().trim();

  const sortedIndustries = useMemo(() =>
    [...industries].sort((a, b) => a.order - b.order),
  [industries]);

  const selectedIndustry = useMemo(() => {
    if (activeIndustry) return sortedIndustries.find((i) => i.slug === activeIndustry);
    if (businessIndustry) return sortedIndustries.find((i) => i.slug === businessIndustry);
    return sortedIndustries[0];
  }, [activeIndustry, businessIndustry, sortedIndustries]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const [indResponse, plugins] = await Promise.all([
          fetchIndustries().catch(() => []),
          fetchAvailablePlugins(),
        ]);
        if (cancelled) return;
        setIndustries(indResponse);
        setAllPlugins(plugins);
        await refreshInstalledPlugins();
        if (!cancelled) setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load marketplace');
          setLoading(false);
        }
      }
    }
    load();
    return () => { cancelled = true; };
  }, [refreshInstalledPlugins]);

  const installed = installedPlugins ?? [];

  const isInstalled = useCallback((slug: string) =>
    installed.some((p) => p.pluginSlug === slug),
  [installed]);

  const getStatus = useCallback((slug: string) =>
    installed.find((p) => p.pluginSlug === slug)?.status,
  [installed]);

  const plugins = useMemo(() => {
    let filtered = allPlugins;

    if (selectedIndustry) {
      filtered = filtered.filter((p) =>
        !p.compatibleIndustries?.length ||
        p.compatibleIndustries.includes(selectedIndustry.slug),
      );
    }

    if (filterMode === 'installed') {
      const installedSlugs = new Set(installed.map((p) => p.pluginSlug));
      filtered = filtered.filter((p) => installedSlugs.has(p.slug));
    } else if (filterMode === 'available') {
      const installedSlugs = new Set(installed.map((p) => p.pluginSlug));
      filtered = filtered.filter((p) => !installedSlugs.has(p.slug));
    } else if (filterMode === 'active') {
      const activeSlugs = new Set(
        installed.filter((p) => p.status === 'enabled').map((p) => p.pluginSlug),
      );
      filtered = filtered.filter((p) => activeSlugs.has(p.slug));
    } else if (filterMode === 'disabled') {
      const disabledSlugs = new Set(
        installed.filter((p) => p.status === 'disabled').map((p) => p.pluginSlug),
      );
      filtered = filtered.filter((p) => disabledSlugs.has(p.slug));
    }

    return filtered;
  }, [allPlugins, selectedIndustry, filterMode, installed]);

  const filteredPlugins = useMemo(() => {
    return plugins.filter((p) => {
      const matchesSearch = !searchQuery.trim()
        || p.name.toLowerCase().includes(searchQuery.toLowerCase())
        || (p.description?.toLowerCase() ?? '').includes(searchQuery.toLowerCase());
      const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [plugins, searchQuery, activeCategory]);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    cats.add('All');
    filteredPlugins.forEach((p) => { if (p.category) cats.add(p.category); });
    return Array.from(cats);
  }, [filteredPlugins]);

  const handleInstall = async (slug: string) => {
    setActionLoading(slug);
    setError(null);
    try {
      await workspaceInstallPlugin(slug);
      await refreshInstalledPlugins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Install failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleEnable = async (slug: string) => {
    setActionLoading(slug);
    setError(null);
    try {
      await workspaceEnablePlugin(slug);
      await refreshInstalledPlugins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enable failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDisable = async (slug: string) => {
    setActionLoading(slug);
    setError(null);
    try {
      await workspaceDisablePlugin(slug);
      await refreshInstalledPlugins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Disable failed');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRemove = async (slug: string) => {
    setActionLoading(slug);
    setError(null);
    try {
      await workspaceRemovePlugin(slug);
      await refreshInstalledPlugins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Remove failed');
    } finally {
      setActionLoading(null);
    }
  };

  const filterCounts = useMemo(() => {
    const installedSlugs = new Set(installed.map((p) => p.pluginSlug));
    const activeSlugs = new Set(installed.filter((p) => p.status === 'enabled').map((p) => p.pluginSlug));
    const disabledSlugs = new Set(installed.filter((p) => p.status === 'disabled').map((p) => p.pluginSlug));
    return {
      all: allPlugins.length,
      installed: installedSlugs.size,
      available: allPlugins.length - installedSlugs.size,
      active: activeSlugs.size,
      disabled: disabledSlugs.size,
    };
  }, [allPlugins, installed]);

  if (loading) {
    return (
      <div style={{ display: 'grid', gap: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Plugins Marketplace</h1>
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
          <Puzzle size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
          <p>Loading marketplace...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Plugins Marketplace</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: '4px 0 0 0' }}>
            Extend your workspace with industry-specific modules and features.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ display: 'flex', borderRadius: 8, border: '1px solid var(--border)', overflow: 'hidden' }}>
            <button
              onClick={() => setViewMode('grid')}
              style={{
                padding: '6px 10px', background: viewMode === 'grid' ? 'var(--bg-card-hover)' : 'transparent',
                border: 'none', cursor: 'pointer', color: 'var(--text-secondary)',
                display: 'flex', alignItems: 'center',
              }}
              title="Grid view"
            ><Grid3X3 size={14} /></button>
            <button
              onClick={() => setViewMode('list')}
              style={{
                padding: '6px 10px', background: viewMode === 'list' ? 'var(--bg-card-hover)' : 'transparent',
                border: 'none', cursor: 'pointer', color: 'var(--text-secondary)',
                display: 'flex', alignItems: 'center',
              }}
              title="List view"
            ><List size={14} /></button>
          </div>
        </div>
      </div>

      {/* Industry Picker */}
      {sortedIndustries.length > 1 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, marginRight: 4 }}>
            Industry:
          </span>
          {sortedIndustries.map((ind) => {
            const isSelected = ind.slug === selectedIndustry?.slug;
            const hasPlugins = allPlugins.some((p) =>
              !p.compatibleIndustries?.length || p.compatibleIndustries.includes(ind.slug),
            );
            return (
              <button
                key={ind.slug}
                onClick={() => setActiveIndustry(ind.slug)}
                style={{
                  padding: '5px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                  border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border-subtle)'}`,
                  background: isSelected ? 'var(--accent-glow)' : 'transparent',
                  color: isSelected ? 'var(--accent)' : hasPlugins ? 'var(--text-primary)' : 'var(--text-muted)',
                  cursor: hasPlugins ? 'pointer' : 'default',
                  opacity: hasPlugins ? 1 : 0.5,
                  transition: 'all 0.15s ease',
                }}
              >
                {ind.iconName && renderIcon(ind.iconName)} {ind.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
        {([
          { key: 'all', label: 'Total Plugins', count: filterCounts.all, color: 'var(--text-primary)' },
          { key: 'available', label: 'Available', count: filterCounts.available, color: 'var(--accent)' },
          { key: 'installed', label: 'Installed', count: filterCounts.installed, color: '#8b5cf6' },
          { key: 'active', label: 'Active', count: filterCounts.active, color: '#22c55e' },
          { key: 'disabled', label: 'Disabled', count: filterCounts.disabled, color: '#f59e0b' },
        ] as const).map((item) => (
          <button
            key={item.key}
            onClick={() => setFilterMode(filterMode === item.key ? 'all' : item.key as FilterMode)}
            style={{
              padding: '12px 16px', borderRadius: 10, cursor: 'pointer',
              border: `1px solid ${filterMode === item.key ? item.color : 'var(--border-subtle)'}`,
              background: filterMode === item.key ? `${item.color}10` : 'var(--bg-card)',
              textAlign: 'left', transition: 'all 0.15s ease',
            }}
          >
            <div style={{ fontSize: 20, fontWeight: 700, color: item.color, margin: 0 }}>{item.count}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, margin: '2px 0 0 0' }}>{item.label}</div>
          </button>
        ))}
      </div>

      {/* Industry features section */}
      {selectedIndustry && (
        <Panel style={{ padding: 16 }}>
          <div
            style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
            onClick={() => setShowFeatures(showFeatures === selectedIndustry.slug ? null : selectedIndustry.slug)}
          >
            {showFeatures === selectedIndustry.slug ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            <Layers size={16} style={{ color: 'var(--accent)' }} />
            <span style={{ fontSize: 13, fontWeight: 700 }}>
              {selectedIndustry.name} Features
            </span>
          </div>

          {showFeatures === selectedIndustry.slug && selectedIndustry.features?.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8, marginTop: 12 }}>
              {selectedIndustry.features.map((feat, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '8px 12px', borderRadius: 8,
                    background: 'var(--bg-card-hover)', fontSize: 12,
                  }}
                >
                  <Check size={12} style={{ color: '#22c55e', flexShrink: 0 }} />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          )}

          {selectedIndustry.activeModules?.length > 0 && (
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 8 }}>
              {selectedIndustry.activeModules.map((mod) => (
                <Badge key={mod} tone="neutral" style={{ fontSize: 10 }}>{mod}</Badge>
              ))}
            </div>
          )}
        </Panel>
      )}

      {error && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 10, background: '#fef2f2', color: '#dc2626', fontSize: 13 }}>
          <AlertCircle size={14} />
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626' }}
          ><X size={14} /></button>
        </div>
      )}

      {/* Search & Category filters */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200, maxWidth: 400 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plugins..."
              style={{
                width: '100%', padding: '10px 14px 10px 36px', borderRadius: 10,
                border: '1px solid var(--border)', background: 'var(--bg-card)',
                color: 'var(--text-primary)', fontSize: 13, outline: 'none',
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              ><X size={14} /></button>
            )}
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                style={{
                  padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600,
                  border: `1px solid ${activeCategory === cat ? 'var(--accent)' : 'var(--border-subtle)'}`,
                  background: activeCategory === cat ? 'var(--accent-glow)' : 'transparent',
                  color: activeCategory === cat ? 'var(--accent)' : 'var(--text-secondary)',
                  cursor: 'pointer', transition: 'all 0.15s ease',
                }}
              >{cat}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Plugin grid / list */}
      {filteredPlugins.length === 0 && !loading && (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
          <Package size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
          <p>No plugins match your current filters.</p>
          <button
            onClick={() => { setSearchQuery(''); setActiveCategory('All'); setFilterMode('all'); }}
            style={{ marginTop: 8, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent)', fontSize: 13, fontWeight: 600 }}
          >Clear all filters</button>
        </div>
      )}

      {viewMode === 'grid' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {filteredPlugins.map((plugin) => (
            <PluginCard
              key={plugin.slug}
              plugin={plugin}
              installed={isInstalled(plugin.slug)}
              status={getStatus(plugin.slug)}
              loading={actionLoading === plugin.slug}
              onInstall={handleInstall}
              onEnable={handleEnable}
              onDisable={handleDisable}
              onRemove={handleRemove}
            />
          ))}
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 8 }}>
          {filteredPlugins.map((plugin) => (
            <PluginRow
              key={plugin.slug}
              plugin={plugin}
              installed={isInstalled(plugin.slug)}
              status={getStatus(plugin.slug)}
              loading={actionLoading === plugin.slug}
              onInstall={handleInstall}
              onEnable={handleEnable}
              onDisable={handleDisable}
              onRemove={handleRemove}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function PluginCard({
  plugin, installed, status, loading,
  onInstall, onEnable, onDisable, onRemove,
}: {
  plugin: PluginDefinitionDTO;
  installed: boolean;
  status?: string;
  loading: boolean;
  onInstall: (slug: string) => void;
  onEnable: (slug: string) => void;
  onDisable: (slug: string) => void;
  onRemove: (slug: string) => void;
}) {
  const isActive = status === 'enabled';

  return (
    <Panel key={plugin.slug} style={{ padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: 20, display: 'grid', gap: 14 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12,
            background: installed && isActive ? 'var(--accent-glow)' : 'var(--bg-card-hover)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20, flexShrink: 0,
          }}>
            {renderIcon(plugin.icon)}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>{plugin.name}</h3>
              {installed && (
                <Badge tone={isActive ? 'success' : 'warning'}>
                  {isActive ? 'Active' : 'Disabled'}
                </Badge>
              )}
              {plugin.popular && !installed && (
                <span style={{ color: 'var(--accent)', fontSize: 10, fontWeight: 700 }}>Popular</span>
              )}
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: 11, margin: '2px 0 0 0' }}>
              {plugin.compatibleIndustries?.length > 0
                ? `Works with ${plugin.compatibleIndustries.join(', ')}`
                : 'Available for all industries'}
            </p>
          </div>
        </div>

        {/* Description */}
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.5, margin: 0 }}>
          {plugin.description}
        </p>

        {/* Feature tags */}
        {plugin.features?.length > 0 && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {plugin.features.map((feat) => (
              <span key={feat} style={{
                fontSize: 11, padding: '2px 8px', borderRadius: 6,
                background: 'var(--bg-card-hover)', color: 'var(--text-muted)',
              }}>{feat}</span>
            ))}
          </div>
        )}

        {/* Meta row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {plugin.category && <Badge tone="neutral">{plugin.category}</Badge>}
          <span style={{ color: 'var(--text-muted)', fontSize: 12, fontWeight: 600 }}>
            {plugin.pricing === 'free' ? 'Free' : 'Premium'}
          </span>
          {plugin.requiresPlan && (
            <Badge tone="warning">{plugin.requiresPlan} plan</Badge>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8 }}>
          {!installed ? (
            <Button onClick={() => onInstall(plugin.slug)} disabled={loading} style={{ flex: 1 }}>
              {loading ? '...' : <><Download size={14} /> Install</>}
            </Button>
          ) : (
            <>
              <Button
                variant={isActive ? 'secondary' : 'primary'}
                onClick={() => isActive ? onDisable(plugin.slug) : onEnable(plugin.slug)}
                disabled={loading}
                style={{ flex: 1 }}
              >
                {loading ? '...' : isActive ? <><X size={14} /> Disable</> : <><Check size={14} /> Enable</>}
              </Button>
              <Button variant="danger" onClick={() => onRemove(plugin.slug)} disabled={loading}>
                {loading ? '...' : <Trash2 size={14} />}
              </Button>
            </>
          )}
        </div>
      </div>
    </Panel>
  );
}

function PluginRow({
  plugin, installed, status, loading,
  onInstall, onEnable, onDisable, onRemove,
}: {
  plugin: PluginDefinitionDTO;
  installed: boolean;
  status?: string;
  loading: boolean;
  onInstall: (slug: string) => void;
  onEnable: (slug: string) => void;
  onDisable: (slug: string) => void;
  onRemove: (slug: string) => void;
}) {
  const isActive = status === 'enabled';

  return (
    <Panel style={{ padding: '12px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10,
          background: installed && isActive ? 'var(--accent-glow)' : 'var(--bg-card-hover)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0,
        }}>
          {renderIcon(plugin.icon)}
        </div>

        <div style={{ flex: 1, minWidth: 180 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>{plugin.name}</span>
            {installed && (
              <Badge tone={isActive ? 'success' : 'warning'} style={{ fontSize: 10 }}>
                {isActive ? 'Active' : 'Disabled'}
              </Badge>
            )}
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: 12, margin: '2px 0 0 0', maxWidth: 400 }}>
            {plugin.description}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {plugin.category && <Badge tone="neutral" style={{ fontSize: 10 }}>{plugin.category}</Badge>}
          <span style={{ color: 'var(--text-muted)', fontSize: 11, fontWeight: 600 }}>
            {plugin.pricing === 'free' ? 'Free' : 'Premium'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          {!installed ? (
            <Button onClick={() => onInstall(plugin.slug)} disabled={loading} size="sm">
              {loading ? '...' : <><Download size={12} /> Install</>}
            </Button>
          ) : (
            <>
              <Button
                variant={isActive ? 'secondary' : 'primary'}
                onClick={() => isActive ? onDisable(plugin.slug) : onEnable(plugin.slug)}
                disabled={loading}
                size="sm"
              >
                {loading ? '...' : isActive ? 'Disable' : 'Enable'}
              </Button>
              <Button variant="danger" onClick={() => onRemove(plugin.slug)} disabled={loading} size="sm">
                {loading ? '...' : <Trash2 size={12} />}
              </Button>
            </>
          )}
        </div>
      </div>
    </Panel>
  );
}

function renderIcon(icon: string) {
  const iconMap: Record<string, string> = {
    ShoppingCart: '🛒',
    Hotel: '🏨',
    ChefHat: '🍽️',
    Pill: '💊',
    Shirt: '👕',
    Scissors: '✂️',
    Wrench: '🔧',
    Car: '🚗',
    Building2: '🏢',
    Dumbbell: '💪',
    ShoppingBag: '🛍️',
    Truck: '🚚',
    UtensilsCrossed: '🍴',
    Factory: '🏭',
    Zap: '⚡',
    Star: '⭐',
  };
  return iconMap[icon] ?? '🧩';
}
