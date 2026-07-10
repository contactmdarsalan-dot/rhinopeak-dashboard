"use client";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { 
  BarChart3, Clock, Loader2, Percent, 
  PieChart, PlusCircle, RefreshCw, Target, Trash2, TrendingUp, 
  Calculator, ShieldCheck 
} from "lucide-react";
import { Badge, Button, Field, Panel, PanelHeader, StatTile } from "@/components/ui/Primitives";
import { Button as UIButton } from "@/components/ui/button";
import { uiText } from "@/lib/i18n";
import { useAppStore } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";
import type { 
  CashFlowResponse, FundFlowResponse, RatioAnalysisResponse, RatioItem, CostCenter, 
  Budget, AgeingAnalysisResponse, ComparativeBalanceSheetResponse, 
  CostCenterReport, BudgetVarianceReport, ControlAccountValidationResponse 
} from "@/lib/domain";
import { 
  getCashFlowInBackend, getFundFlowInBackend, getRatioAnalysisInBackend, 
  getAgeingAnalysisInBackend, getComparativeBalanceSheetInBackend, 
  listCostCentersInBackend, createCostCenterInBackend, deleteCostCenterInBackend, 
  getCostCenterReportInBackend, listBudgetsInBackend, createBudgetInBackend, 
  deleteBudgetInBackend, getBudgetVarianceInBackend, validateControlAccountsInBackend 
} from "@/lib/api";

type AATab = "cashflow" | "fundflow" | "ratios" | "costcenters" | "budgets" | "ageing" | "comparative" | "controlaccounts";

const TABS = [
  { id: "cashflow", label: "Cash Flow", icon: TrendingUp },
  { id: "fundflow", label: "Fund Flow", icon: BarChart3 },
  { id: "ratios", label: "Ratios", icon: Percent },
  { id: "costcenters", label: "Cost Centers", icon: Target },
  { id: "budgets", label: "Budgets", icon: Calculator },
  { id: "ageing", label: "Ageing", icon: Clock },
  { id: "comparative", label: "Comparative BS", icon: PieChart },
  { id: "controlaccounts", label: "Control Accts", icon: ShieldCheck },
];

const cg = (v: number) => formatCurrency(v);
const todayStr = () => new Date().toISOString().slice(0, 10);

// Cash Flow Tab
function CashFlowTab({ tx }: { tx: (v: string) => string }) {
  const [data, setData] = useState<CashFlowResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState(todayStr());

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const res = await getCashFlowInBackend(from || undefined, to);
        if (!cancelled) setData(res);
      } catch {}
      if (!cancelled) setLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [from, to]);

  const refresh = useCallback(() => {
    setLoading(true);
    getCashFlowInBackend(from || undefined, to)
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [from, to]);

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      <div style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'flex-end',justifyContent:'flex-start'}}>
        <Field label={tx('From')}><input type="date" value={from} onChange={e=>setFrom(e.target.value)} style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
        <Field label={tx('To')}><input type="date" value={to} onChange={e=>setTo(e.target.value)} style={{background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:10,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
        <Button variant="ghost" onClick={refresh}><RefreshCw size={15}/>{tx('Refresh')}</Button>
      </div>

      {loading ? <div style={{display:'flex',justifyContent:'center',padding:40}}><Loader2 className="animate-spin" style={{color:'var(--text-muted)'}}/></div>
      : data && (
        <>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:12}}>
            <StatTile label={tx('Opening Cash')} value={cg(data.openingCash)} tone="accent"/>
            <StatTile label={tx('Closing Cash')} value={cg(data.closingCash)} tone="success"/>
            <StatTile label={tx('Net Cash Change')} value={cg(data.netCashChange)} tone={data.netCashChange>=0?'success':'danger'}/>
          </div>

          <Panel>
            <PanelHeader title={tx('Operating Activities')} subtitle={tx('Indirect Method')}/>
            <div style={{padding:16,display:'flex',flexDirection:'column',gap:8,fontSize:13}}>
              <div style={{display:'flex',justifyContent:'space-between'}}><span>Net Profit</span><strong>{cg(data.operatingActivities.netProfit)}</strong></div>
              <div style={{display:'flex',justifyContent:'space-between',paddingLeft:12,color:'var(--text-secondary)'}}><span>Depreciation Adjustment</span><span>{cg(data.operatingActivities.adjustments.depreciation)}</span></div>
              <div style={{display:'flex',justifyContent:'space-between',paddingLeft:12,color:'var(--text-secondary)'}}><span>Changes in Receivables</span><span>{cg(data.operatingActivities.adjustments.changesInReceivables)}</span></div>
              <div style={{display:'flex',justifyContent:'space-between',paddingLeft:12,color:'var(--text-secondary)'}}><span>Changes in Payables</span><span>{cg(data.operatingActivities.adjustments.changesInPayables)}</span></div>
              <div style={{display:'flex',justifyContent:'space-between',paddingLeft:12,color:'var(--text-secondary)'}}><span>Changes in Inventory</span><span>{cg(data.operatingActivities.adjustments.changesInInventory)}</span></div>
              <div style={{display:'flex',justifyContent:'space-between',fontWeight:700,borderTop:'1px solid var(--border)',paddingTop:8,marginTop:4}}><span>Net Cash from Operating Activities</span><span>{cg(data.operatingActivities.netCashFromOperations)}</span></div>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title={tx('Investing & Financing Activities')}/>
            <div style={{padding:16,display:'flex',flexDirection:'column',gap:8,fontSize:13}}>
              <div style={{display:'flex',justifyContent:'space-between'}}><span>Net Cash from Investing Activities</span><strong>{cg(data.investingActivities.netCashFromInvesting)}</strong></div>
              <div style={{display:'flex',justifyContent:'space-between'}}><span>Net Cash from Financing Activities</span><strong>{cg(data.financingActivities.netCashFromFinancing)}</strong></div>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}

// Fund Flow Tab
function FundFlowTab({ tx }: { tx: (v: string) => string }) {
  const [data, setData] = useState<FundFlowResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getFundFlowInBackend()
      .then((res) => { if (!cancelled) setData(res); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      {loading ? <div style={{display:'flex',justifyContent:'center',padding:40}}><Loader2 className="animate-spin" style={{color:'var(--text-muted)'}}/></div>
      : data && (
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14}}>
          <Panel>
            <PanelHeader title={tx('Sources of Funds')} subtitle={`Total: ${cg(data.sources.total)}`}/>
            <div style={{padding:12,display:'flex',flexDirection:'column',gap:6}}>
              {data.sources.items.map((item, idx) => (
                <div key={idx} style={{display:'flex',justifyContent:'space-between',fontSize:13,padding:'6px 0',borderBottom:'1px solid var(--border-subtle)'}}>
                  <span>{item.name}</span>
                  <strong>{cg(item.amount)}</strong>
                </div>
              ))}
            </div>
          </Panel>

          <Panel>
            <PanelHeader title={tx('Applications of Funds')} subtitle={`Total: ${cg(data.applications.total)}`}/>
            <div style={{padding:12,display:'flex',flexDirection:'column',gap:6}}>
              {data.applications.items.map((item, idx) => (
                <div key={idx} style={{display:'flex',justifyContent:'space-between',fontSize:13,padding:'6px 0',borderBottom:'1px solid var(--border-subtle)'}}>
                  <span>{item.name}</span>
                  <strong>{cg(item.amount)}</strong>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}

// Ratios Tab
function RatiosTab() {
  const [data, setData] = useState<RatioAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getRatioAnalysisInBackend()
      .then((res) => { if (!cancelled) setData(res); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      {loading ? <div style={{display:'flex',justifyContent:'center',padding:40}}><Loader2 className="animate-spin" style={{color:'var(--text-muted)'}}/></div>
      : data && (
        <div style={{display:'flex',flexDirection:'column',gap:14}}>
          {Object.entries(data.ratios).map(([category, ratios]: [string, Record<string, RatioItem>]) => (
            <Panel key={category}>
              <PanelHeader title={category.toUpperCase() + " RATIOS"}/>
              <div style={{overflowX:'auto'}}>
                <table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
                  <thead><tr style={{borderBottom:'1px solid var(--border)',textAlign:'left'}}>
                    <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>Ratio</th>
                    <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>Formula</th>
                    <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>Benchmark</th>
                    <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>Value</th>
                  </tr></thead>
                  <tbody>
                    {Object.entries(ratios).map(([name, r]: [string, RatioItem]) => (
                      <tr key={name} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                        <td style={{padding:'8px 12px',fontWeight:600,color:'var(--text-primary)'}}>{name.replace(/([A-Z])/g, ' $1')}</td>
                        <td style={{padding:'8px 12px',color:'var(--text-secondary)'}}>{r.formula}</td>
                        <td style={{padding:'8px 12px',color:'var(--text-muted)'}}>{r.benchmark}</td>
                        <td style={{padding:'8px 12px',textAlign:'right',fontWeight:700,color:'var(--text-primary)'}}>{r.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}

// Cost Centers Tab
function CostCentersTab({ tx }: { tx: (v: string) => string }) {
  const [centers, setCenters] = useState<CostCenter[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedCenter, setSelectedCenter] = useState<CostCenter | null>(null);
  const [report, setReport] = useState<CostCenterReport | null>(null);

  const fetch = useCallback(async () => {
    try {
      const res = await listCostCentersInBackend();
      setCenters(res.costCenters);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
     
    void fetch();
  }, [fetch]);

  const fetchReport = useCallback(async (ccId: string) => {
    try {
      const res = await getCostCenterReportInBackend();
      const found = res.report.find((r: CostCenterReport) => r.costCenterId === ccId) || null;
      setReport(found);
    } catch { /* ignore */ }
  }, []);

  const handleAdd = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await createCostCenterInBackend({
        name: name.trim(),
        department: code.trim() || undefined,
      });
      setShowAdd(false); setName(""); setCode("");
      await fetch();
    } catch { /* ignore */ }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCostCenterInBackend(id);
      if (selectedCenter?.costCenterId === id) {
        setSelectedCenter(null);
        setReport(null);
      }
      await fetch();
    } catch { /* ignore */ }
  };

  return (
    <div style={{display:'grid',gridTemplateColumns:'280px 1fr',gap:14}}>
      <div style={{display:'flex',flexDirection:'column',gap:12,alignItems:'stretch'}}>
        <Button onClick={()=>setShowAdd(!showAdd)}><PlusCircle size={15}/>{tx('Add Cost Center')}</Button>
        
        {showAdd && (
          <Panel style={{padding:12}}>
            <Field label="Name"><input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Sales Dept" style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:8,padding:'6px 10px',fontSize:12,color:'var(--text-primary)',outline:'none'}}/></Field>
            <div style={{marginTop:8}}>
              <Field label="Department"><input value={code} onChange={e=>setCode(e.target.value)} placeholder="e.g. Sales" style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:8,padding:'6px 10px',fontSize:12,color:'var(--text-primary)',outline:'none'}}/></Field>
            </div>
            <div style={{display:'flex',gap:6,marginTop:10}}>
              <Button onClick={handleAdd} disabled={saving}>{saving?tx('Saving...'):tx('Add')}</Button>
              <Button variant="ghost" onClick={()=>setShowAdd(false)}>{tx('Cancel')}</Button>
            </div>
          </Panel>
        )}

        <Panel style={{maxHeight:400,overflowY:'auto'}}>
          <PanelHeader title={tx('Cost Centers')}/>
          <div style={{padding:6}}>
            {centers.map(cc => {
              const isSelected = selectedCenter?.costCenterId === cc.costCenterId;
              return (
                <div key={cc.costCenterId} onClick={()=>{setSelectedCenter(cc); fetchReport(cc.costCenterId);}}
                  style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 10px',borderRadius:8,background:isSelected?'var(--accent-glow)':'transparent',cursor:'pointer',marginBottom:4}}
                >
                  <span style={{fontSize:13,fontWeight:isSelected?700:500,color:'var(--text-primary)'}}>{cc.name}</span>
                  <UIButton variant="ghost" size="icon-sm" onClick={(e)=>{e.stopPropagation(); handleDelete(cc.costCenterId);}}><Trash2 size={13}/></UIButton>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      <div>
        {report && selectedCenter ? (
          <Panel>
            <PanelHeader title={selectedCenter.name} subtitle={tx('Cost Center Report')}/>
            <div style={{padding:16}}>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(130px, 1fr))',gap:16,marginBottom:16}}>
                <StatTile label="Budget Amount" value={cg(report.budgetAmount)} tone="neutral"/>
                <StatTile label="Actual Amount" value={cg(report.actualAmount)} tone="accent"/>
                <StatTile label="Variance" value={cg(report.variance)} tone={report.variance>=0?'success':'danger'}/>
              </div>
              <div style={{marginTop:16}}>
                <h4 style={{fontSize:13,fontWeight:700,marginBottom:8}}>{tx('Budget Utilization')}</h4>
                <div style={{width:'100%',background:'var(--border-subtle)',height:10,borderRadius:5,overflow:'hidden'}}>
                  <div style={{width:`${Math.min(100, (report.actualAmount / (report.budgetAmount || 1)) * 100)}%`, background:'var(--accent)', height:'100%'}}></div>
                </div>
                <div style={{display:'flex',justifyContent:'space-between',fontSize:12,marginTop:6,color:'var(--text-secondary)'}}>
                  <span>{((report.actualAmount / (report.budgetAmount || 1)) * 100).toFixed(1)}% {tx('Used')}</span>
                  <span>{cg(report.actualAmount)} / {cg(report.budgetAmount)}</span>
                </div>
              </div>
            </div>
          </Panel>
        ) : <div style={{padding:60,textAlign:'center',color:'var(--text-muted)',fontSize:13}}>{tx('Select a cost center to view report.')}</div>}
      </div>
    </div>
  );
}

// Budgets Tab
function BudgetsTab({ tx }: { tx: (v: string) => string }) {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [amt, setAmt] = useState("");
  const [period, setPeriod] = useState("");
  const [saving, setSaving] = useState(false);
  const [variance, setVariance] = useState<BudgetVarianceReport | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listBudgetsInBackend(), getBudgetVarianceInBackend()])
      .then(([r1, r2]) => { if (!cancelled) { setBudgets(r1.budgets); setVariance(r2.report); } })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const refreshBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const [r1, r2] = await Promise.all([listBudgetsInBackend(), getBudgetVarianceInBackend()]);
      setBudgets(r1.budgets);
      setVariance(r2.report);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  const handleAdd = async () => {
    if (!name.trim() || !category.trim() || !amt) return;
    setSaving(true);
    try {
      await createBudgetInBackend({
        name: name.trim(),
        category: category.trim(),
        budgetedAmount: parseFloat(amt) || 0,
        notes: period.trim() || "Monthly",
        fiscalYear: "2081/2082",
      });
      setShowAdd(false); setName(""); setCategory(""); setAmt(""); setPeriod("");
      await refreshBudgets();
    } catch { /* ignore */ }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteBudgetInBackend(id);
      await refreshBudgets();
    } catch { /* ignore */ }
  };

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      <div style={{display:'flex',gap:12,alignItems:'center',justifyContent:'center',flexWrap:'wrap'}}>
        <Button onClick={()=>setShowAdd(!showAdd)}><PlusCircle size={15}/>{tx('Create Budget')}</Button>
        {variance && (
          <div style={{display:'flex',gap:12}}>
            <StatTile label="Total Budgeted" value={cg(variance.totalBudgeted)} tone="accent"/>
            <StatTile label="Total Actual" value={cg(variance.totalActual)} tone="neutral"/>
            <StatTile label="Total Variance" value={cg(variance.totalVariance)} tone={variance.totalVariance>=0?'success':'danger'}/>
          </div>
        )}
      </div>

      {showAdd && (
        <Panel style={{padding:16}}>
          <h3 style={{color:'var(--text-primary)',fontSize:14,fontWeight:700,marginBottom:12}}>{tx('Create Budget')}</h3>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12}}>
            <Field label="Name"><input value={name} onChange={e=>setName(e.target.value)} placeholder="Marketing Budget" style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:8,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
            <Field label="Category"><input value={category} onChange={e=>setCategory(e.target.value)} placeholder="Expense" style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:8,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
            <Field label="Budgeted Amount"><input type="number" value={amt} onChange={e=>setAmt(e.target.value)} placeholder="0" style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:8,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
            <Field label="Period"><input value={period} onChange={e=>setPeriod(e.target.value)} placeholder="Monthly" style={{width:'100%',background:'var(--bg-card)',border:'1px solid var(--border)',borderRadius:8,padding:'8px 12px',color:'var(--text-primary)',fontSize:13,outline:'none'}}/></Field>
          </div>
          <div style={{display:'flex',gap:8,marginTop:14}}>
            <Button onClick={handleAdd} disabled={saving}>{saving?tx('Saving...'):tx('Create')}</Button>
            <Button variant="ghost" onClick={()=>setShowAdd(false)}>{tx('Cancel')}</Button>
          </div>
        </Panel>
      )}

      <Panel>
        <PanelHeader title={tx('Budget Variance Report')}/>
        {loading ? <div style={{display:'flex',justifyContent:'center',padding:40}}><Loader2 className="animate-spin" style={{color:'var(--text-muted)'}}/></div>
        : budgets.length === 0 ? <div style={{padding:20,textAlign:'center',color:'var(--text-muted)'}}>{tx('No budgets defined yet.')}</div>
        : <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
            <thead><tr style={{borderBottom:'1px solid var(--border)',textAlign:'left'}}>
              <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>{tx('Budget')}</th>
              <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>{tx('Category')}</th>
              <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('Budgeted')}</th>
              <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('Actual')}</th>
              <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('Variance')}</th>
              <th style={{padding:'8px 12px',textAlign:'center',color:'var(--text-muted)'}}>{tx('Status')}</th>
              <th style={{width:50}}></th>
            </tr></thead>
            <tbody>
              {variance?.budgets?.map((b) => (
                <tr key={b.budgetId} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                  <td style={{padding:'8px 12px',fontWeight:600,color:'var(--text-primary)'}}>{b.name}</td>
                  <td style={{padding:'8px 12px',color:'var(--text-secondary)'}}>{b.category}</td>
                  <td style={{padding:'8px 12px',textAlign:'right',color:'var(--text-primary)'}}>{cg(b.budgetedAmount)}</td>
                  <td style={{padding:'8px 12px',textAlign:'right',color:'var(--text-primary)'}}>{cg(b.actualAmount)}</td>
                  <td style={{padding:'8px 12px',textAlign:'right',color:b.variance>=0?'var(--success)':'var(--danger)'}}>{cg(b.variance)} ({b.variancePercent}%)</td>
                  <td style={{padding:'8px 12px',textAlign:'center'}}>
                    <Badge tone={b.status==='Under Budget'?'success':b.status==='On Track'?'info':'warning'}>{tx(b.status)}</Badge>
                  </td>
                  <td style={{padding:'8px 12px',textAlign:'center'}}>
                    <UIButton variant="ghost" size="icon-sm" onClick={()=>handleDelete(b.budgetId)}><Trash2 size={14}/></UIButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>}
      </Panel>
    </div>
  );
}

// Ageing Tab
function AgeingTab({ tx }: { tx: (v: string) => string }) {
  const [data, setData] = useState<AgeingAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState<"Receivables" | "Payables">("Receivables");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const res = await getAgeingAnalysisInBackend(type);
        if (!cancelled) setData(res);
      } catch {}
      if (!cancelled) setLoading(false);
    };
    load();
    return () => { cancelled = true; };
  }, [type]);

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      <div style={{display:'flex',gap:8}}>
        <Button variant={type==="Receivables"?"secondary":"ghost"} onClick={()=>setType("Receivables")}>{tx('Receivables Ageing')}</Button>
        <Button variant={type==="Payables"?"secondary":"ghost"} onClick={()=>setType("Payables")}>{tx('Payables Ageing')}</Button>
      </div>

      {loading ? <div style={{display:'flex',justifyContent:'center',padding:40}}><Loader2 className="animate-spin" style={{color:'var(--text-muted)'}}/></div>
      : data && (
        <>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,maxWidth:400}}>
            <StatTile label={tx('Total Outstanding')} value={cg(data.totalAmount)} tone="warning"/>
          </div>

          <Panel>
            <PanelHeader title={tx('Ageing Buckets')} subtitle={tx('Outstanding time distribution')}/>
            <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
              <thead><tr style={{borderBottom:'1px solid var(--border)',textAlign:'left'}}>
                <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>{tx('Time Range')}</th>
                <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('Invoices')}</th>
                <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('Amount')}</th>
              </tr></thead>
              <tbody>
                {data.buckets.map((b, idx) => (
                  <tr key={idx} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                    <td style={{padding:'8px 12px',fontWeight:600,color:'var(--text-primary)'}}>{b.label}</td>
                    <td style={{padding:'8px 12px',textAlign:'right',color:'var(--text-secondary)'}}>{b.count}</td>
                    <td style={{padding:'8px 12px',textAlign:'right',fontWeight:700,color:'var(--text-primary)'}}>{cg(b.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </Panel>
        </>
      )}
    </div>
  );
}

// Comparative BS Tab
function ComparativeBSTab({ tx }: { tx: (v: string) => string }) {
  const [data, setData] = useState<ComparativeBalanceSheetResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getComparativeBalanceSheetInBackend()
      .then((res) => { if (!cancelled) setData(res); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      {loading ? <div style={{display:'flex',justifyContent:'center',padding:40}}><Loader2 className="animate-spin" style={{color:'var(--text-muted)'}}/></div>
      : data && (
        <Panel>
          <PanelHeader title={tx('Comparative Balance Sheet')} subtitle={`${data.currentPeriod} vs ${data.previousPeriod}`}/>
          <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
            <thead><tr style={{borderBottom:'1px solid var(--border)',textAlign:'left'}}>
              <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>{tx('Account')}</th>
              <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>{tx('Group')}</th>
              <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx(data.currentPeriod)}</th>
              <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx(data.previousPeriod)}</th>
              <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('Change')}</th>
            </tr></thead>
            <tbody>
              {data.accounts.map((ac, idx) => (
                <tr key={idx} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                  <td style={{padding:'8px 12px',fontWeight:600,color:'var(--text-primary)'}}>{ac.name}</td>
                  <td style={{padding:'8px 12px',color:'var(--text-secondary)'}}>{ac.groupName}</td>
                  <td style={{padding:'8px 12px',textAlign:'right',color:'var(--text-primary)'}}>{cg(ac.currentAmount)}</td>
                  <td style={{padding:'8px 12px',textAlign:'right',color:'var(--text-primary)'}}>{cg(ac.previousAmount)}</td>
                  <td style={{padding:'8px 12px',textAlign:'right',color:ac.change>=0?'var(--success)':'var(--danger)'}}>{cg(ac.change)} ({ac.changePercent}%)</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </Panel>
      )}
    </div>
  );
}

// Control Account Validation Tab
function ControlAccountsTab({ tx }: { tx: (v: string) => string }) {
  const [data, setData] = useState<ControlAccountValidationResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const handleValidate = async () => {
    setLoading(true);
    try {
      const res = await validateControlAccountsInBackend();
      setData(res);
    } catch {}
    finally { setLoading(false); }
  };

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      <div style={{display:'flex',gap:8}}>
        <Button onClick={handleValidate} disabled={loading}>
          {loading ? <Loader2 size={15} className="animate-spin" style={{marginRight:4}}/> : <ShieldCheck size={15} style={{marginRight:4}}/>}
          {loading ? tx('Validating...') : tx('Run Validation')}
        </Button>
      </div>

      {!data && !loading && (
        <div style={{textAlign:'center',padding:40,color:'var(--text-muted)',fontSize:13}}>
          {tx('Click "Run Validation" to check control account balances.')}
        </div>
      )}

      {data && (
        <>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:12}}>
            <StatTile label={tx('Status')} value={data.valid ? tx('All Balanced') : tx('Discrepancies Found')} tone={data.valid ? 'success' : 'danger'}/>
            <StatTile label={tx('Accounts Checked')} value={`${data.results.length}`} tone="neutral"/>
          </div>

          {data.errors?.length > 0 && (
            <div style={{padding:'10px 14px',borderRadius:10,background:'color-mix(in srgb, var(--danger) 10%, transparent)',color:'var(--danger)',fontSize:13}}>
              {data.errors.map((e, i) => <div key={i}>{e}</div>)}
            </div>
          )}

          <Panel>
            <PanelHeader title={tx('Validation Results')}/>
            <div style={{overflowX:'auto'}}><table style={{width:'100%',borderCollapse:'collapse',fontSize:13}}>
              <thead><tr style={{borderBottom:'1px solid var(--border)',textAlign:'left'}}>
                <th style={{padding:'8px 12px',color:'var(--text-muted)'}}>{tx('Account')}</th>
                <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('Sub-Ledger')}</th>
                <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('GL Balance')}</th>
                <th style={{padding:'8px 12px',textAlign:'right',color:'var(--text-muted)'}}>{tx('Difference')}</th>
              </tr></thead>
              <tbody>
                {data.results.map((r, idx) => (
                  <tr key={idx} style={{borderBottom:'1px solid var(--border-subtle)'}}>
                    <td style={{padding:'8px 12px',fontWeight:600,color:'var(--text-primary)'}}>{r.accountName}</td>
                    <td style={{padding:'8px 12px',textAlign:'right',color:'var(--text-primary)'}}>{cg(r.subLedgerTotal)}</td>
                    <td style={{padding:'8px 12px',textAlign:'right',color:'var(--text-primary)'}}>{cg(r.glBalance)}</td>
                    <td style={{padding:'8px 12px',textAlign:'right',fontWeight:700,color:r.difference === 0 ? 'var(--success)' : 'var(--danger)'}}>{cg(r.difference)}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </Panel>
        </>
      )}
    </div>
  );
}

// Main Page Orchestrator
export function AdvancedAccountingPage() {
  const [activeTab, setActiveTab] = useState<AATab>("cashflow");
  const { settings } = useAppStore();
  const lang = settings.language;
  const tx = useCallback((v: string) => uiText(lang, v), [lang]);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{display:"flex",gap:4,overflowX:"auto",paddingBottom:4,borderBottom:"1px solid var(--border)",scrollbarWidth:"thin",justifyContent:"flex-start"}}>
        {TABS.map(({id,label,icon:Icon}) => {
          const isActive = activeTab === id;
          return (
            <UIButton key={id} variant="ghost" onClick={()=>setActiveTab(id as AATab)}
              style={{borderRadius:"8px 8px 0 0",
                background:isActive?"var(--accent-glow)":"transparent",
                color:isActive?"var(--text-primary)":"var(--text-muted)",
                fontWeight:isActive?700:500,
                borderBottom:isActive?"2px solid var(--accent)":"2px solid transparent",marginBottom:-1
              }}
            ><Icon size={15}/><span>{label}</span></UIButton>
          );
        })}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} transition={{duration:0.18}}>
          {activeTab === "cashflow" && <CashFlowTab tx={tx} />}
          {activeTab === "fundflow" && <FundFlowTab tx={tx} />}
          {activeTab === "ratios" && <RatiosTab />}
          {activeTab === "costcenters" && <CostCentersTab tx={tx} />}
          {activeTab === "budgets" && <BudgetsTab tx={tx} />}
          {activeTab === "ageing" && <AgeingTab tx={tx} />}
          {activeTab === "comparative" && <ComparativeBSTab tx={tx} />}
          {activeTab === "controlaccounts" && <ControlAccountsTab tx={tx} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export default AdvancedAccountingPage;
