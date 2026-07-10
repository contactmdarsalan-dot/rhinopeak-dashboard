# Module 03: UI Design System

> **Volume 2:** Complete SRS  
> **Module:** 03 of 35  
> **Est. Pages:** 20  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03  
> **Dependencies:** None (foundation module)

---

## 1. Description & Purpose

The RhinoKhata Design System defines the visual language, component library, layout patterns, and interaction behaviors used across the web dashboard, mobile app, and PDF outputs.

## 2. Design Philosophy

**"Clarity First"** — borrowed from Linear, Vercel, and Stripe. Every interface decision prioritizes:

- Information density with zero visual noise
- Actionable insights over raw data tables
- Mobile-responsive layouts (320px to 4K)
- WCAG 2.1 AA accessibility compliance
- Dark mode support with OS preference detection

## 3. Design Tokens

> **Canonical reference:** [Volume 6, Chapter 01 — Design System Overview](../../volume-06/01-design-system-overview.md). Values below match the canonical token set.

### Colors

| Token | Value (Light) | Value (Dark) | Usage |
|-------|---------------|--------------|-------|
| --color-primary | #1A3C5E | #4A90C4 | Navigation, headings, primary buttons |
| --color-accent | #E8541A | #FF6B3D | CTAs, alerts, upgrade prompts |
| --color-success | #27AE60 | #2ECC71 | Positive metrics, stock OK, payment success |
| --color-warning | #F39C12 | #F1C40F | Low stock, approaching limits |
| --color-danger | #E74C3C | #E74C3C | Errors, stockouts, overdue |
| --color-surface | #F5F7FA | #1A1D23 | Page/card backgrounds |
| --color-text | #2C3E50 | #E0E0E0 | Body text |
| --color-text-muted | #7F8C8D | #8892A4 | Secondary text |
| --color-border | #E1E5EA | #2D3138 | Dividers, card borders |

### Typography

| Token | Value | Usage |
|-------|-------|-------|
| --font-sans | Inter, system-ui | All UI text |
| --font-mono | JetBrains Mono | Numbers, currency, code |
| --text-xs | 0.75rem (12px) | Labels, metadata |
| --text-sm | 0.875rem (14px) | Body, table cells |
| --text-base | 1rem (16px) | Default text |
| --text-lg | 1.125rem (18px) | Section headings |
| --text-xl | 1.25rem (20px) | Page titles |
| --text-2xl | 1.5rem (24px) | Dashboard KPI values |
| --text-3xl | 1.875rem (30px) | Hero numbers |

### Spacing

Base unit: 4px. All spacing in multiples of 4px.

| Token | Value | Example |
|-------|-------|---------|
| --space-1 | 4px | Inset padding (tight) |
| --space-2 | 8px | Element gap |
| --space-3 | 12px | Card padding (mobile) |
| --space-4 | 16px | Card padding (desktop) |
| --space-6 | 24px | Section spacing |
| --space-8 | 32px | Page margins |
| --space-12 | 48px | Major sections |

### Shadows

| Token | Value | Usage |
|-------|-------|-------|
| --shadow-card | 0 2px 8px rgba(0,0,0,0.08) | Card elevation |
| --shadow-dropdown | 0 4px 16px rgba(0,0,0,0.12) | Dropdowns, popovers |
| --shadow-modal | 0 8px 32px rgba(0,0,0,0.16) | Modals, drawers |

### Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| --radius-sm | 6px | Buttons, inputs |
| --radius-md | 8px | Cards, modals |
| --radius-lg | 12px | Large components |
| --radius-full | 9999px | Badges, avatars |

## 4. Layout

### Application Shell

```
┌──────────────────────────────────────────────────────────┐
│  TOPBAR: Logo | Search | Notifications | User | Upgrade  │
├──────────┬───────────────────────────────────────────────┤
│ SIDEBAR  │              MAIN CONTENT                     │
│ ───────  │                                               │
│ Dashboard│  Page Header (Title + Breadcrumb + Actions)    │
│ Sales    │  ───────────────────────────────────────────  │
│ Inventory│  [KPI Cards] (4-column grid)                   │
│ Purchases│  ───────────────────────────────────────────  │
│ Accounting│ [Charts] (60/40 split or full-width)          │
│ Mfg      │  ───────────────────────────────────────────  │
│ ───────  │  [Data Table] with filters + pagination        │
│ Settings │                                               │
│ Billing  │                                               │
└──────────┴───────────────────────────────────────────────┘
```

### Breakpoints

| Breakpoint | Min Width | Layout |
|------------|-----------|--------|
| Mobile | 320px | Bottom tab nav, single column, collapsed KPIs, full-width charts |
| Tablet | 768px | Icon-only sidebar, 2-column KPIs, simplified charts |
| Desktop | 1024px | Full sidebar, 4-column KPIs, dual-chart layout |
| Wide | 1440px | Max-width container, data-dense tables |

## 5. Component Library

### Core Components

| Component | States | Variants |
|-----------|--------|----------|
| Button | default, hover, active, disabled, loading | primary, secondary, ghost, danger |
| Input | default, focus, error, disabled | text, number, email, password, search |
| Select | default, open, disabled | single, multi (tags) |
| Modal | closed, open, closing | alert, form, confirm |
| Table | default, row-hover, selected, sorted | striped, bordered, compact |
| Card | default, hover, selected | stat, list, chart |
| Badge | default | success, warning, danger, info, neutral |
| Toast | appear, visible, dismiss | success, error, warning, info |
| Drawer | closed, open | left, right |
| Pagination | default, disabled | numbered, prev/next, load-more |
| Tab | default, active, hover | underline, pill, icon |
| Toggle | on, off, disabled | — |
| Progress | determinate, indeterminate | bar, circle |

### KPI Card

```
┌──────────────────────────────┐
│  ┌──────┐                    │
│  │ Icon │  Label             │
│  └──────┘                    │
│                              │
│  ₹1,24,500     ▲ 12.3%       │
│  (value)      (trend)        │
│                              │
│  vs last period: ₹1,10,000   │
└──────────────────────────────┘
```

### Data Table

```
┌──────────────────────────────────────────────────────────┐
│ Search...    [Filter] [Export] [+ New]                    │
├────┬──────────┬────────┬───────┬───────┬──────┬──────────┤
│ #  │ Customer │ Amount │ Tax   │ Total │ Date │ Actions  │
├────┼──────────┼────────┼───────┼───────┼──────┼──────────┤
│ 1  │ Hari      │ 5,000  │ 650   │ 5,650 │ 01/07│ ✏️ 🗑️   │
│ 2  │ Sita      │ 12,000 │ 1,560 │ 13,560│ 01/07│ ✏️ 🗑️   │
├────┴──────────┴────────┴───────┴───────┴──────┴──────────┤
│ Showing 1-10 of 245            ← 1 2 3 ... 25 →         │
└──────────────────────────────────────────────────────────┘
```

## 6. Accessibility

| Requirement | Target | Verification |
|-------------|--------|-------------|
| Color contrast | WCAG AA (4.5:1 text, 3:1 large text) | Automated + manual |
| Keyboard navigation | All interactive elements reachable via Tab | Manual testing |
| Screen reader labels | All non-decorative elements have aria-labels | Automated audit |
| Focus indicators | Visible 2px ring on all focusable elements | Visual inspection |
| Touch targets | Min 44x44px for all interactive elements | Measurement |
| Reduced motion | Respect prefers-reduced-motion | Automatic |

## 7. Dark Mode

All components support automatic dark mode via CSS `prefers-color-scheme` with manual override in settings. Dark mode uses:

- Surface: #1A1D23 (instead of white)
- Text: #E0E0E0 (instead of dark)
- Reduced shadow intensity (dark surfaces cast minimal shadows)
- Adjusted accent colors for contrast on dark backgrounds

## 8. Responsive Behavior

| Element | Mobile (<768px) | Desktop (≥1024px) |
|---------|-----------------|-------------------|
| Sidebar | Bottom tab navigation | Persistent side panel |
| KPI cards | 2-column grid, scrollable | 4-column fixed grid |
| Data tables | Card view (stacked) | Full table with columns |
| Charts | Full width, simplified | Dual or full width |
| Modals | Full-screen drawer | Centered overlay |
| Actions | Bottom sheet menu | Inline toolbar |

---

## Related Documentation
- **Database**: [Schema Reference](../../volume-04/11-data-dictionary.md)
- **UI**: [Screen Designs](../../volume-06/01-design-system-overview.md)
- **SRS**: [Module UI Framework & Navigation](./README.md) (this document)

---

---

## Related Documentation
- **Database**: [Schema Reference](../../volume-04/11-data-dictionary.md)
- **UI**: [Screen Designs](../../volume-06/01-design-system-overview.md)
- **SRS**: [Module UI Framework & Navigation](./README.md) (this document)

---

*End of Module 03: UI Design System*
