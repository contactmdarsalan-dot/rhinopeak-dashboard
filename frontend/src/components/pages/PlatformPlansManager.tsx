'use client';
import { FormEvent, useState, useMemo } from 'react';
import {
  Banknote,
  CheckCircle2,
  Flag,
  Plus,
  RefreshCcw,
  Trash2,
  Pencil,
  type LucideIcon,
} from 'lucide-react';
import {
  createPlatformPlan,
  createPlatformPlanFeature,
  deletePlatformPlan,
  deletePlatformPlanFeature,
  patchPlatformPlan,
  patchPlatformPlanFeature,
} from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usePlansQuery, usePlanFeaturesQuery, platformKeys } from '@/lib/hooks/usePlatformQueries';
import type { Plan, PlanFeature } from '@/lib/domain';
import { Badge, Button, Field, Modal, controlStyle } from '@/components/ui/Primitives';
import { defaultPlans, defaultPlanFeatures } from '@/lib/defaultPlans';

type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent';
type ManageTab = 'plans' | 'features';

const featureCategories: PlanFeature['category'][] = [
  'analytics', 'sales', 'inventory', 'reports', 'team', 'support', 'integration', 'compliance',
];

const featureCategoryLabels: Record<PlanFeature['category'], string> = {
  analytics: 'Analytics',
  sales: 'Sales',
  inventory: 'Inventory',
  reports: 'Reports',
  team: 'Team',
  support: 'Support',
  integration: 'Integration',
  compliance: 'Compliance',
};

function categoryTone(cat: PlanFeature['category']): BadgeTone {
  if (cat === 'analytics' || cat === 'reports') return 'accent';
  if (cat === 'sales' || cat === 'inventory') return 'success';
  if (cat === 'team' || cat === 'support') return 'info';
  return 'neutral';
}

function readableDate(raw?: string) {
  if (!raw) return '—';
  const d = new Date(raw);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const formRow: React.CSSProperties = {
  display: 'flex',
  gap: 12,
  alignItems: 'flex-start',
};

const formCol: React.CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
};

interface PlatformPlansManagerProps {
  accessToken: string;
}

export function PlatformPlansManager({ accessToken }: PlatformPlansManagerProps) {
  const [tab, setTab] = useState<ManageTab>('plans');
  const queryClient = useQueryClient();

  const plansQuery = usePlansQuery();
  const featuresQuery = usePlanFeaturesQuery();

  const plans = plansQuery.data ?? defaultPlans;
  const features = featuresQuery.data ?? defaultPlanFeatures;
  const loading = plansQuery.isLoading || featuresQuery.isLoading;

  const [localMessage, setLocalMessage] = useState('');
  const [localError, setLocalError] = useState('');

  const [showCreatePlan, setShowCreatePlan] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [planForm, setPlanForm] = useState({
    name: '', slug: '', description: '', monthlyPrice: 0, annualPrice: 0,
    currency: 'NPR', featureIds: [] as string[], highlighted: false, isActive: true,
    sortOrder: 1, badgeText: '', ctaText: 'Start My Free 14-Day Trial', ctaHref: '/signup',
  });

  const [showCreateFeature, setShowCreateFeature] = useState(false);
  const [editingFeature, setEditingFeature] = useState<PlanFeature | null>(null);
  const [featureForm, setFeatureForm] = useState({ name: '', description: '', category: 'analytics' as PlanFeature['category'] });

  const [showDeletePlan, setShowDeletePlan] = useState<Plan | null>(null);
  const [showDeleteFeature, setShowDeleteFeature] = useState<PlanFeature | null>(null);

  const invalidatePlans = () => {
    queryClient.invalidateQueries({ queryKey: platformKeys.plans });
  };
  const invalidateFeatures = () => {
    queryClient.invalidateQueries({ queryKey: platformKeys.features });
  };

  // ── Mutations ──────────────────────────────────────────────────────────

  const savePlanMutation = useMutation({
    mutationFn: async () => {
      const payload = { ...planForm, slug: planForm.slug || planForm.name.toLowerCase().replace(/\s+/g, '-') };
      if (editingPlan) {
        const res = await patchPlatformPlan(accessToken, editingPlan.id, payload);
        return res.plan;
      }
      const res = await createPlatformPlan(accessToken, payload);
      return res.plan;
    },
    onSuccess: () => {
      invalidatePlans();
      setShowCreatePlan(false);
      resetPlanForm();
      setLocalMessage(editingPlan ? 'Plan updated.' : 'Plan created.');
      setLocalError('');
    },
    onError: () => {
      setLocalError('Failed to save plan. Backend may be unavailable.');
    },
  });

  const saveFeatureMutation = useMutation({
    mutationFn: async () => {
      if (editingFeature) {
        const res = await patchPlatformPlanFeature(accessToken, editingFeature.id, featureForm);
        return res.feature;
      }
      const res = await createPlatformPlanFeature(accessToken, featureForm);
      return res.feature;
    },
    onSuccess: () => {
      invalidateFeatures();
      setShowCreateFeature(false);
      resetFeatureForm();
      setLocalMessage(editingFeature ? 'Feature updated.' : 'Feature created.');
      setLocalError('');
    },
    onError: () => {
      setLocalError('Failed to save feature. Backend may be unavailable.');
    },
  });

  const deletePlanMutation = useMutation({
    mutationFn: async (plan: Plan) => {
      await deletePlatformPlan(accessToken, plan.id);
    },
    onSuccess: () => {
      invalidatePlans();
      setShowDeletePlan(null);
      setLocalMessage('Plan deleted.');
      setLocalError('');
    },
    onError: () => {
      setLocalError('Failed to delete plan.');
    },
  });

  const deleteFeatureMutation = useMutation({
    mutationFn: async (feature: PlanFeature) => {
      await deletePlatformPlanFeature(accessToken, feature.id);
    },
    onSuccess: () => {
      invalidateFeatures();
      setShowDeleteFeature(null);
      setLocalMessage('Feature deleted.');
      setLocalError('');
    },
    onError: () => {
      setLocalError('Failed to delete feature.');
    },
  });

  const isMutating = savePlanMutation.isPending || deletePlanMutation.isPending ||
    saveFeatureMutation.isPending || deleteFeatureMutation.isPending;

  const resetPlanForm = () => {
    setPlanForm({
      name: '', slug: '', description: '', monthlyPrice: 0, annualPrice: 0,
      currency: 'NPR', featureIds: [], highlighted: false, isActive: true,
      sortOrder: plans.length + 1, badgeText: '', ctaText: 'Start My Free 14-Day Trial', ctaHref: '/signup',
    });
    setEditingPlan(null);
  };

  const resetFeatureForm = () => {
    setFeatureForm({ name: '', description: '', category: 'analytics' });
    setEditingFeature(null);
  };

  const handleEditPlan = (plan: Plan) => {
    setPlanForm({
      name: plan.name, slug: plan.slug, description: plan.description,
      monthlyPrice: plan.monthlyPrice, annualPrice: plan.annualPrice,
      currency: plan.currency, featureIds: [...plan.featureIds],
      highlighted: plan.highlighted, isActive: plan.isActive,
      sortOrder: plan.sortOrder, badgeText: plan.badgeText ?? '',
      ctaText: plan.ctaText, ctaHref: plan.ctaHref,
    });
    setEditingPlan(plan);
    setShowCreatePlan(true);
  };

  const handleEditFeature = (feature: PlanFeature) => {
    setFeatureForm({ name: feature.name, description: feature.description, category: feature.category });
    setEditingFeature(feature);
    setShowCreateFeature(true);
  };

  const toggleFeatureId = (id: string) => {
    setPlanForm((prev) => ({
      ...prev,
      featureIds: prev.featureIds.includes(id)
        ? prev.featureIds.filter((fid) => fid !== id)
        : [...prev.featureIds, id],
    }));
  };

  const groupedFeatures = useMemo(() => {
    const grouped: Record<string, PlanFeature[]> = {};
    for (const cat of featureCategories) {
      const items = features.filter((f) => f.category === cat);
      if (items.length) grouped[cat] = items;
    }
    return grouped;
  }, [features]);

  const refreshData = () => {
    invalidatePlans();
    invalidateFeatures();
  };

  if (loading) {
    return <div style={{ padding: 24, color: 'var(--text-muted)' }}>Loading plans and features…</div>;
  }

  return (
    <>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <Button variant={tab === 'plans' ? 'primary' : 'secondary'} onClick={() => setTab('plans')}>
          <Banknote size={14} /> Plans
        </Button>
        <Button variant={tab === 'features' ? 'primary' : 'secondary'} onClick={() => setTab('features')}>
          <Flag size={14} /> Features
        </Button>
      </div>

      {(localMessage || localError) && (
        <div
          style={{
            marginBottom: 16, padding: '8px 12px', borderRadius: 8, fontSize: 13,
            border: `1px solid ${localError ? 'color-mix(in srgb, var(--danger) 26%, transparent)' : 'color-mix(in srgb, var(--success) 25%, transparent)'}`,
            background: localError ? 'color-mix(in srgb, var(--danger) 10%, transparent)' : 'color-mix(in srgb, var(--success) 10%, transparent)',
            color: localError ? 'var(--danger)' : 'var(--success)',
          }}
        >
          {localError || localMessage}
        </div>
      )}

      {tab === 'plans' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <p style={{ fontWeight: 900, fontSize: 18, color: 'var(--text-primary)' }}>Pricing Plans</p>
              <p className="platform-muted" style={{ fontSize: 12 }}>Manage plans shown on the landing page</p>
            </div>
            <div className="platform-toolbar">
              <Button onClick={() => { resetPlanForm(); setShowCreatePlan(true); }}>
                <Plus size={14} /> Create plan
              </Button>
              <Button variant="secondary" onClick={refreshData} disabled={isMutating}>
                <RefreshCcw size={14} /> Refresh
              </Button>
            </div>
          </div>
          <div className="platform-table-wrap">
            <table className="platform-table">
              <thead>
                <tr>
                  <th>Plan</th>
                  <th>Price (mo/yr)</th>
                  <th>Currency</th>
                  <th>Features</th>
                  <th>Status</th>
                  <th>Order</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {plans.filter((p) => p.isActive).sort((a, b) => a.sortOrder - b.sortOrder).map((plan) => (
                  <tr key={plan.id}>
                    <td data-label="Plan">
                      <p style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{plan.name}</p>
                      <p className="platform-muted" style={{ fontSize: 12, maxWidth: 300 }}>{plan.description}</p>
                      {plan.highlighted && <Badge tone="accent">Featured</Badge>}
                    </td>
                    <td data-label="Price (mo/yr)">
                      <p style={{ fontWeight: 700 }}>{plan.monthlyPrice > 0 ? `${plan.currency} ${plan.monthlyPrice.toLocaleString()}` : 'Custom'}</p>
                      <p className="platform-muted" style={{ fontSize: 12 }}>{plan.annualPrice > 0 ? `${plan.currency} ${plan.annualPrice.toLocaleString()}/yr` : '—'}</p>
                    </td>
                    <td data-label="Currency"><span className="platform-muted">{plan.currency}</span></td>
                    <td data-label="Features">
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', maxWidth: 320 }}>
                        {plan.featureIds.slice(0, 4).map((fid) => {
                          const feat = features.find((f) => f.id === fid);
                          return feat ? <Badge key={fid} tone="success">{feat.name}</Badge> : null;
                        })}
                        {plan.featureIds.length > 4 && (
                          <Badge tone="neutral">+{plan.featureIds.length - 4}</Badge>
                        )}
                      </div>
                    </td>
                    <td data-label="Status"><Badge tone={plan.isActive ? 'success' : 'neutral'}>{plan.isActive ? 'Active' : 'Inactive'}</Badge></td>
                    <td data-label="Order"><span className="platform-muted">{plan.sortOrder}</span></td>
                    <td data-label="Actions">
                      <div className="platform-toolbar" style={{ flexWrap: 'wrap' }}>
                        <Button variant="secondary" disabled={isMutating} onClick={() => handleEditPlan(plan)}>
                          <Pencil size={14} /> Edit
                        </Button>
                        <Button variant="danger" disabled={isMutating} onClick={() => setShowDeletePlan(plan)}>
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'features' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <p style={{ fontWeight: 900, fontSize: 18, color: 'var(--text-primary)' }}>Plan Features</p>
              <p className="platform-muted" style={{ fontSize: 12 }}>Manage features that can be assigned to plans</p>
            </div>
            <div className="platform-toolbar">
              <Button onClick={() => { resetFeatureForm(); setShowCreateFeature(true); }}>
                <Plus size={14} /> Create feature
              </Button>
              <Button variant="secondary" onClick={refreshData} disabled={isMutating}>
                <RefreshCcw size={14} /> Refresh
              </Button>
            </div>
          </div>
          <div className="platform-table-wrap">
            <table className="platform-table">
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>Category</th>
                  <th>Used by</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {features.map((feature) => {
                  const usageCount = plans.filter((p) => p.featureIds.includes(feature.id)).length;
                  return (
                    <tr key={feature.id}>
                      <td data-label="Feature">
                        <p style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{feature.name}</p>
                        <p className="platform-muted" style={{ fontSize: 12, maxWidth: 360 }}>{feature.description}</p>
                      </td>
                      <td data-label="Category"><Badge tone={categoryTone(feature.category)}>{featureCategoryLabels[feature.category]}</Badge></td>
                      <td data-label="Used by">
                        <span className="platform-muted">{usageCount} plan{usageCount !== 1 ? 's' : ''}</span>
                      </td>
                      <td data-label="Actions">
                        <div className="platform-toolbar">
                          <Button variant="secondary" disabled={isMutating} onClick={() => handleEditFeature(feature)}>
                            <Pencil size={14} /> Edit
                          </Button>
                          <Button variant="danger" disabled={isMutating} onClick={() => setShowDeleteFeature(feature)}>
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Create / Edit Plan Modal */}
      {showCreatePlan && (
        <Modal title={editingPlan ? 'Edit Plan' : 'Create Plan'} onClose={() => { setShowCreatePlan(false); resetPlanForm(); }}>
          <form onSubmit={(event) => { event.preventDefault(); savePlanMutation.mutate(); }} style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 8 }}>
            <div style={formRow}>
              <div style={formCol}>
                <Field label="Plan name">
                  <input value={planForm.name} onChange={(e) => setPlanForm((p) => ({ ...p, name: e.target.value }))} required style={controlStyle} placeholder="e.g. Professional" />
                </Field>
              </div>
              <div style={formCol}>
                <Field label="Slug">
                  <input value={planForm.slug} onChange={(e) => setPlanForm((p) => ({ ...p, slug: e.target.value }))} style={controlStyle} placeholder="Auto-generated if empty" />
                </Field>
              </div>
            </div>
            <Field label="Description">
              <input value={planForm.description} onChange={(e) => setPlanForm((p) => ({ ...p, description: e.target.value }))} required style={controlStyle} placeholder="e.g. Ideal for growing businesses" />
            </Field>
            <div style={formRow}>
              <div style={formCol}>
                <Field label="Monthly price">
                  <input type="number" min={0} value={planForm.monthlyPrice} onChange={(e) => setPlanForm((p) => ({ ...p, monthlyPrice: Number(e.target.value) }))} style={controlStyle} />
                </Field>
              </div>
              <div style={formCol}>
                <Field label="Annual price (per month)">
                  <input type="number" min={0} value={planForm.annualPrice} onChange={(e) => setPlanForm((p) => ({ ...p, annualPrice: Number(e.target.value) }))} style={controlStyle} />
                </Field>
              </div>
              <div style={formCol}>
                <Field label="Currency">
                  <select value={planForm.currency} onChange={(e) => setPlanForm((p) => ({ ...p, currency: e.target.value }))} style={controlStyle}>
                    {['NPR', 'USD', 'GBP', 'EUR'].map((c) => <option key={c}>{c}</option>)}
                  </select>
                </Field>
              </div>
            </div>
            <div style={formRow}>
              <div style={{ ...formCol, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" id="plan-highlighted" checked={planForm.highlighted} onChange={(e) => setPlanForm((p) => ({ ...p, highlighted: e.target.checked }))} />
                <label htmlFor="plan-highlighted" style={{ fontSize: 13, color: 'var(--text-primary)' }}>Featured plan</label>
              </div>
              <div style={{ ...formCol, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" id="plan-active" checked={planForm.isActive} onChange={(e) => setPlanForm((p) => ({ ...p, isActive: e.target.checked }))} />
                <label htmlFor="plan-active" style={{ fontSize: 13, color: 'var(--text-primary)' }}>Active</label>
              </div>
              <div style={formCol}>
                <Field label="Sort order">
                  <input type="number" min={1} value={planForm.sortOrder} onChange={(e) => setPlanForm((p) => ({ ...p, sortOrder: Number(e.target.value) }))} style={controlStyle} />
                </Field>
              </div>
            </div>
            <div style={formRow}>
              <div style={formCol}>
                <Field label="Badge text (optional)">
                  <input value={planForm.badgeText} onChange={(e) => setPlanForm((p) => ({ ...p, badgeText: e.target.value }))} style={controlStyle} placeholder="e.g. Get 2 months free" />
                </Field>
              </div>
              <div style={formCol}>
                <Field label="CTA text">
                  <input value={planForm.ctaText} onChange={(e) => setPlanForm((p) => ({ ...p, ctaText: e.target.value }))} style={controlStyle} />
                </Field>
              </div>
              <div style={formCol}>
                <Field label="CTA link">
                  <input value={planForm.ctaHref} onChange={(e) => setPlanForm((p) => ({ ...p, ctaHref: e.target.value }))} style={controlStyle} />
                </Field>
              </div>
            </div>

            <div>
              <p style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)', marginBottom: 8 }}>Features</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 300, overflowY: 'auto', padding: 8, border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
                {Object.entries(groupedFeatures).map(([cat, catFeatures]) => (
                  <div key={cat}>
                    <p style={{ fontWeight: 600, fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {featureCategoryLabels[cat as PlanFeature['category']]}
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {catFeatures.map((feat) => (
                        <label
                          key={feat.id}
                          style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer',
                            padding: '4px 10px', borderRadius: 6,
                            border: `1px solid ${planForm.featureIds.includes(feat.id) ? 'var(--accent)' : 'var(--border-subtle)'}`,
                            background: planForm.featureIds.includes(feat.id) ? 'color-mix(in srgb, var(--accent) 10%, transparent)' : 'transparent',
                            fontSize: 13, color: 'var(--text-primary)', userSelect: 'none',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={planForm.featureIds.includes(feat.id)}
                            onChange={() => toggleFeatureId(feat.id)}
                            style={{ accentColor: 'var(--accent)' }}
                          />
                          {feat.name}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                Selected {planForm.featureIds.length} of {features.length} features
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
              <Button variant="secondary" type="button" onClick={() => { setShowCreatePlan(false); resetPlanForm(); }}>Cancel</Button>
              <Button type="submit" disabled={savePlanMutation.isPending || !planForm.name}>
                {editingPlan ? 'Update Plan' : 'Create Plan'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Create / Edit Feature Modal */}
      {showCreateFeature && (
        <Modal title={editingFeature ? 'Edit Feature' : 'Create Feature'} onClose={() => { setShowCreateFeature(false); resetFeatureForm(); }}>
          <form onSubmit={(event) => { event.preventDefault(); saveFeatureMutation.mutate(); }} style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 8 }}>
            <Field label="Feature name">
              <input value={featureForm.name} onChange={(e) => setFeatureForm((f) => ({ ...f, name: e.target.value }))} required style={controlStyle} placeholder="e.g. Real-time analytics" />
            </Field>
            <Field label="Description">
              <input value={featureForm.description} onChange={(e) => setFeatureForm((f) => ({ ...f, description: e.target.value }))} required style={controlStyle} placeholder="Brief description of the feature" />
            </Field>
            <Field label="Category">
              <select value={featureForm.category} onChange={(e) => setFeatureForm((f) => ({ ...f, category: e.target.value as PlanFeature['category'] }))} style={controlStyle}>
                {featureCategories.map((cat) => (
                  <option key={cat} value={cat}>{featureCategoryLabels[cat]}</option>
                ))}
              </select>
            </Field>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
              <Button variant="secondary" type="button" onClick={() => { setShowCreateFeature(false); resetFeatureForm(); }}>Cancel</Button>
              <Button type="submit" disabled={saveFeatureMutation.isPending || !featureForm.name}>
                {editingFeature ? 'Update Feature' : 'Create Feature'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Plan Confirmation */}
      {showDeletePlan && (
        <Modal title="Delete Plan" onClose={() => setShowDeletePlan(null)}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.5 }}>
            Are you sure you want to delete <strong>{showDeletePlan.name}</strong>? This cannot be undone.
            {showDeletePlan.featureIds.length > 0 && (
              <span style={{ display: 'block', marginTop: 8, color: 'var(--warning)' }}>
                This plan has {showDeletePlan.featureIds.length} feature{showDeletePlan.featureIds.length !== 1 ? 's' : ''} assigned.
              </span>
            )}
          </p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowDeletePlan(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => deletePlanMutation.mutate(showDeletePlan)} disabled={deletePlanMutation.isPending}>Delete</Button>
          </div>
        </Modal>
      )}

      {/* Delete Feature Confirmation */}
      {showDeleteFeature && (
        <Modal title="Delete Feature" onClose={() => setShowDeleteFeature(null)}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.5 }}>
            Are you sure you want to delete <strong>{showDeleteFeature.name}</strong>? This cannot be undone.
          </p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowDeleteFeature(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => deleteFeatureMutation.mutate(showDeleteFeature)} disabled={deleteFeatureMutation.isPending}>Delete</Button>
          </div>
        </Modal>
      )}
    </>
  );
}
