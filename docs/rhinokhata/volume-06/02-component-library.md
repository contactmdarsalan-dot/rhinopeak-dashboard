# Chapter 02: Component Library

> **Volume 6:** UI/UX Design Specification  
> **Chapter:** 02 of 12  
> **Est. Pages:** 40  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Component Architecture

```
┌──────────────────────────────────────┐
│          Page Components              │
│  (Module pages, composed of widgets) │
├──────────────────────────────────────┤
│          Widget Components            │
│  (DataTable, FormPanel, KPICard,     │
│   ChartWidget, KanbanBoard)          │
├──────────────────────────────────────┤
│          Composite Components         │
│  (PageHeader, FilterBar, ActionMenu, │
│   ConfirmDialog, StatusBadge)        │
├──────────────────────────────────────┤
│          Primitive Components         │
│  (Button, Input, Select, Table,      │
│   Modal, Tabs, Card, Badge, Toast)   │
└──────────────────────────────────────┘
```

---

## 2. Primitive Components

### 2.1 Button

```
Variants:
  ┌───────────────────────────────────────────────┐
  │  [Primary]  [Secondary]  [Outline]  [Ghost]   │
  │  [Danger]    [Success]    [Warning]  [Link]    │
  │  ─────────────────                             │
  │  [Icon+Label]  [Icon only]  [Loading...]       │
  └───────────────────────────────────────────────┘

Sizes:    sm (32px) | md (40px) | lg (48px)
States:   default | hover | active | disabled | loading
Width:    auto | full

Properties:
  variant: "primary" | "secondary" | "outline" | "ghost" | "danger" | "success"
  size: "sm" | "md" | "lg"
  loading: boolean
  icon: IconName
  iconPosition: "left" | "right"
  disabled: boolean
  fullWidth: boolean
```

### 2.2 Input

```
┌───────────────────────────────────────────────┐
│  Label                                          │
│  ┌───────────────────────────────────────────┐ │
│  │  [Icon]  Input text...         [Clear]    │ │
│  └───────────────────────────────────────────┘ │
│  Hint text or error message                     │
└───────────────────────────────────────────────┘

Types:    text | email | number | password | search | date | phone
States:   default | focused | error | disabled | read-only
Prefix:   Icon or text (₹, $, kg, pcs)
Suffix:   Icon, button, or text (%, /, clear)
```

### 2.3 Select

```
┌───────────────────────────────────────────────┐
│  Label                                          │
│  ┌───────────────────────────────────────────┐ │
│  │  Selected item                    [▼]     │ │
│  └───────────────────────────────────────────┘ │
│  ┌───────────────────────────────────────────┐ │
│  │  Search...                                │ │
│  │  ─────────────────────                    │ │
│  │  ✓ Option 1                               │ │
│  │    Option 2                               │ │
│  │    Option 3 (disabled)                    │ │
│  │  ─────────────────────                    │ │
│  │    + Create new...                        │ │
│  └───────────────────────────────────────────┘ │
└───────────────────────────────────────────────┘

Variants: single | multi | searchable | creatable
```

### 2.4 DataTable

```
┌──────────────────────────────────────────────────────────────────┐
│  Search...          [Filter]  [Export]  [Columns]  [Refresh]     │
├────┬──────────┬──────────┬──────────┬──────────┬────────────────┤
│  # │ Order No │ Customer │  Date    │  Amount  │    Status      │
├────┼──────────┼──────────┼──────────┼──────────┼────────────────┤
│  1 │ INV-0042 │ Ram Steel│ 07/15   │ ₹91,248  │  ● Confirmed  │
│  2 │ INV-0043 │ Sita Con │ 07/14   │ ₹45,000  │  ○ Draft       │
│  3 │ INV-0044 │ Hari Engg│ 07/13   │ ₹1,20,000│  ● Paid        │
├────┼──────────┴──────────┴──────────┴──────────┴────────────────┤
│  Showing 3 of 142       < 1 2 3 ... 8 >     Rows: 20 ▼         │
└──────────────────────────────────────────────────────────────────┘

Features:
  - Sortable columns (click header to toggle asc/desc)
  - Resizable columns (drag column borders)
  - Row selection (checkbox, single/multi)
  - Expandable rows (click to show detail panel)
  - Bulk actions toolbar (appears when rows selected)
  - Column visibility toggle
  - Export to CSV / Excel / PDF
  - Virtual scrolling for 10K+ rows
  - Sticky header and first column

Pagination: cursor-based (preferred) or offset-based
```

### 2.5 Modal / Dialog

```
┌───────────────────────────────────────────────┐
│  ┌─────────────────────────────────────────┐  │
│  │  Title                           [✕]   │  │
│  ├─────────────────────────────────────────┤  │
│  │  Content area                            │  │
│  │  (scrollable if long)                    │  │
│  │                                          │  │
│  ├─────────────────────────────────────────┤  │
│  │  [Cancel]                     [Confirm]  │  │
│  └─────────────────────────────────────────┘  │
└───────────────────────────────────────────────┘

Sizes:    sm (400px) | md (600px) | lg (800px) | xl (1000px) | full
Variants: modal | drawer (slides from right) | confirm (destructive)
Behavior:
  - Close on Escape key
  - Close on backdrop click (configurable)
  - Focus trap within modal
  - Prevent background scroll
```

### 2.6 Toast / Notification

```
┌───────────────────────────────────────────────┐
│  ┌─────────────────────────────────────────┐  │
│  │  ✓ Success    Order confirmed      [✕] │  │
│  └─────────────────────────────────────────┘  │
│  ┌─────────────────────────────────────────┐  │
│  │  ✕ Error     Payment failed       [✕]  │  │
│  └─────────────────────────────────────────┘  │
│  ┌─────────────────────────────────────────┐  │
│  │  ℹ Info      Report ready         [✕]   │  │
│  └─────────────────────────────────────────┘  │
└───────────────────────────────────────────────┘

Position:  top-right (default) | top-center | bottom-right
Duration:  5s (can be dismissed earlier)
Stack:     Max 3 visible, rest queued
Variants:  success | error | warning | info | loading
```

---

## 3. Composite Components

### 3.1 PageHeader

```
┌──────────────────────────────────────────────────────────────┐
│  Dashboard / Sales / Orders        [Create Order] [Export]   │
│  ──────────────────────────────────────────────────────────  │
│  Sales Orders                          Showing 142 orders    │
│  Manage and track all sales transactions                     │
└──────────────────────────────────────────────────────────────┘
```

### 3.2 FilterBar

```
┌──────────────────────────────────────────────────────────────┐
│  [Status: ▼ All]  [Customer:] [Date From:] [Date To:]        │
│  [Clear All]  [Save Filter]                          3 active │
└──────────────────────────────────────────────────────────────┘
```

### 3.3 StatusBadge

```
Variants:
  ● Draft (gray)      ● Confirmed (blue)    ● Shipped (purple)
  ● Delivered (cyan)  ● Invoiced (indigo)   ● Paid (green)
  ● Partial (orange)  ● Overdue (red)       ● Cancelled (gray)
  ● Active (green)    ● Inactive (gray)     ● Hold (yellow)

Size: sm (16px), md (20px), lg (24px)
With dot indicator + label text
```

### 3.4 ConfirmDialog

```
┌───────────────────────────────────────────────┐
│  ┌─────────────────────────────────────────┐  │
│  │  ⚠ Delete Order                         │  │
│  │                                          │  │
│  │  Are you sure you want to delete         │  │
│  │  order INV-2026-0042? This action        │  │
│  │  cannot be undone.                       │  │
│  │                                          │  │
│  │  Reason (required):                      │  │
│  │  ┌─────────────────────────────────────┐ │  │
│  │  │  Customer requested cancellation   │ │  │
│  │  └─────────────────────────────────────┘ │  │
│  │                                          │  │
│  │  [Cancel]              [Delete Order]    │  │
│  └─────────────────────────────────────────┘  │
└───────────────────────────────────────────────┘
```

### 3.5 EmptyState

```
┌───────────────────────────────────────────────┐
│                                                │
│              📦 (illustration)                 │
│                                                │
│         No orders yet                          │
│         Create your first sales order          │
│         to get started.                        │
│                                                │
│           [+ Create Order]                     │
│                                                │
└───────────────────────────────────────────────┘
```

---

*End of Chapter 02: Component Library*
