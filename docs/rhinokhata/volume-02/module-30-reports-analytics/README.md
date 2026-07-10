# Module 30: Reports & Analytics

> **Volume 2:** Complete SRS  
> **Module:** 30 of 35  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** All modules (universal reporting layer)

---

## 1. Description & Purpose

The Reports & Analytics module provides a unified reporting engine with configurable dashboards, report builders, drill-down, export capabilities, and BI integration. It aggregates data from all operational modules into actionable insights.

## 2. Functional Requirements

### 2.1 Report Builder

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-RPT-001 | Drag-and-drop report builder (no SQL) | P1 |
| RK-REQ-RPT-002 | Data source selection from any module | P1 |
| RK-REQ-RPT-003 | Column selection, sorting, grouping | P1 |
| RK-REQ-RPT-004 | Filters: date range, field values, relative dates | P1 |
| RK-REQ-RPT-005 | Aggregation: sum, avg, count, min, max | P1 |
| RK-REQ-RPT-006 | Pivot table with row and column dimensions | P2 |

### 2.2 Pre-built Reports

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-RPT-010 | Module-specific pre-built reports (defined per module) | P0 |
| RK-REQ-RPT-011 | Cross-module reports (e.g., Sales + Inventory + Purchase) | P1 |
| RK-REQ-RPT-012 | Executive summary dashboard | P0 |

### 2.3 Dashboards

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-RPT-020 | Dashboard creation with multiple widgets | P0 |
| RK-REQ-RPT-021 | Widget types: KPI card, bar chart, line chart, pie chart, table, gauge | P0 |
| RK-REQ-RPT-022 | Dashboard sharing and role-based visibility | P1 |
| RK-REQ-RPT-023 | Auto-refresh interval (dashboard-level) | P1 |
| RK-REQ-RPT-024 | Drill-down from chart to detail | P1 |

### 2.4 Export & Scheduling

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-RPT-030 | Export: PDF, Excel, CSV | P0 |
| RK-REQ-RPT-031 | Scheduled report delivery via email | P1 |
| RK-REQ-RPT-032 | Report schedule: daily, weekly, monthly, custom | P1 |
| RK-REQ-RPT-033 | Report bursting (different recipients get different filters) | P2 |

### 2.5 BI & External Analytics

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-RPT-040 | Materialized views for analytical queries | P1 |
| RK-REQ-RPT-041 | BI tool integration (Metabase, Power BI, Tableau) via read replica | P1 |
| RK-REQ-RPT-042 | OLAP cube for multi-dimensional analysis | P2 |

### 2.6 KPI Library

| ID | Requirement | Priority |
|----|-------------|----------|
| RK-REQ-RPT-050 | Pre-defined KPI library per module | P1 |
| RK-REQ-RPT-051 | KPI goal vs actual tracking | P1 |
| RK-REQ-RPT-052 | KPI trend indicators (up/down/flat) | P1 |
| RK-REQ-RPT-053 | KPI targets and alerts (above/below threshold) | P2 |

## 3. Business Rules

| ID | Rule |
|----|------|
| RK-BR-RPT-001 | Report data reflects committed (not draft) transactions |
| RK-BR-RPT-002 | Cross-module reports respect workspace data isolation |
| RK-BR-RPT-003 | Scheduled reports fail gracefully and retry |
| RK-BR-RPT-004 | Large reports paginated or streamed (not full load in memory) |
| RK-BR-RPT-005 | KPI calculation method documented per metric |

## 4. Data Requirements

### Dashboard Entity

| Field | Type |
|-------|------|
| id | string |
| name | string |
| ownerId | string |
| layout | JSON (widget positions) |
| isDefault | boolean |
| isPublic | boolean |
| refreshInterval | int (seconds, 0 = manual) |

### ReportWidget Entity

| Field | Type |
|-------|------|
| id | string |
| dashboardId | string |
| type | enum (kpi, bar, line, pie, table, gauge) |
| title | string |
| dataSource | string (module/report ref) |
| config | JSON |
| width | int (columns, 1-12) |
| height | int (rows) |

### ScheduledReport Entity

| Field | Type |
|-------|------|
| id | string |
| reportId | string |
| schedule | cron expression |
| recipients | string[] (emails) |
| format | enum (pdf, xlsx, csv) |
| lastSentAt | datetime |
| nextRunAt | datetime |

## 5. UI Requirements

### Pages

| Page | Route |
|------|-------|
| Analytics Dashboard | /analytics |
| Dashboard List | /analytics/dashboards |
| Dashboard View | /analytics/dashboards/:id |
| Report Builder | /analytics/report-builder |
| Saved Reports | /analytics/reports |
| Scheduled Reports | /analytics/schedules |
| KPI Library | /analytics/kpis |
| KPI Goal Setting | /analytics/kpis/goals |

### Dashboard UI

```
┌──────────────────────────────────────────────────────────────┐
│  EXECUTIVE DASHBOARD     [Add Widget] [Edit] [Share] [↻]    │
├─────────────┬───────────────┬──────────────┬─────────────────┤
│ Revenue MTD │ Gross Margin  │ Orders Today │ Top Product     │
│ ₹42,50,000  │   32.5%       │     47       │ Steel Chair     │
│ ▲ +12% vs   │ ▲ +1.2% vs    │ ▲ +8 vs      │ ₹8,50,000      │
│  last month  │  last month   │  yesterday   │                 │
├─────────────┴───────────────┴──────────────┴─────────────────┤
│  REVENUE TREND (Last 90 Days)                                │
│  ████████████████████████████████████████████████            │
│  ┌─────────────────────────────────────────────┐             │
│  │           Chart Area (Line Chart)            │             │
│  │    Apr ── May ── Jun ── Jul                  │             │
│  └─────────────────────────────────────────────┘             │
├──────────────────────────────┬───────────────────────────────┤
│  TOP CUSTOMERS               │  INVENTORY ALERTS             │
│  ─────────────────────       │  ─────────────────────        │
│  Ram Steel    ₹5.2L          │  ⚠ Steel Pipe   Below ROL    │
│  Sita Const   ₹4.8L          │  ⚠ Paint Black  Out of Stock │
│  Hari Engg    ₹3.1L          │  ✓ Chair Foam   OK           │
└──────────────────────────────┴───────────────────────────────┘
```

## 6. Reports

| Report | Description |
|--------|-------------|
| Executive Dashboard | Company-wide KPIs |
| Module-specific reports | Per-module operational reports |
| Custom Reports | User-defined via report builder |
| Scheduled Reports | Auto-delivered on cadence |
| KPI Scorecard | Goal vs actual across all KPIs |

## 7. Integration Points

| Module | Integration |
|--------|-------------|
| All modules | Data source for reports and dashboards |
| Notifications | Scheduled report delivery |
| Notifications | KPI threshold alerts |
| Accounting | Financial statement reporting |

---

## Related Documentation
- **API**: [Reports & Analytics APIs](../../volume-05/18-reports-analytics-apis.md)
- **UI**: [Screen Designs](../../volume-06/09-reports-analytics-designs.md)
- **SRS**: [Module Reports & Analytics](./README.md) (this document)

---

---

## Related Documentation
- **API**: [Reports & Analytics APIs](../../volume-05/18-reports-analytics-apis.md)
- **UI**: [Screen Designs](../../volume-06/09-reports-analytics-designs.md)
- **SRS**: [Module Reports & Analytics](./README.md) (this document)

---

*End of Module 30: Reports & Analytics*
