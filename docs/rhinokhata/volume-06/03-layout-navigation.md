# Chapter 03: Layout & Navigation

> **Volume 6:** UI/UX Design Specification  
> **Chapter:** 03 of 12  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Dashboard Shell

```
┌──────────────────────────────────────────────────────────────┐
│  ☰  RhinoKhata    [Search...]            🔔  👤 Ram Sharma  │
├──────────┬───────────────────────────────────────────────────┤
│          │                                                    │
│  📊 Dash │  ┌──────────────────────────────────────────────┐ │
│  🛒 Sales│  │  PAGE CONTENT AREA                            │ │
│  📦 Inv  │  │                                               │ │
│  💰 Acc  │  │  (scrollable, fills remaining height)         │ │
│  🏭 Mfg  │  │                                               │ │
│  👥 HR   │  │                                               │ │
│  📋 Proj │  │                                               │ │
│  📈 Rpt  │  └──────────────────────────────────────────────┘ │
│  ⚙ Set   │                                                    │
│          │                                                    │
├──────────┴───────────────────────────────────────────────────┤
│  © 2026 RhinoKhata Labs                      v1.0.0          │
└──────────────────────────────────────────────────────────────┘

Sidebar: 240px (collapsible to 64px icon-only)
Header:  56px
Footer:  32px (minimal)
Content: 100% remaining height, scrollable
```

---

## 2. Sidebar Navigation

### 2.1 Expanded State (240px)

```
☰ RhinoKhata                     Collapse
──────────────────────────────────────────────
📊 Dashboard
──────────────────────────────────────────────
🛒 Sales                        ▸ 5 pending
  ├── Dashboard
  ├── Quotations
  ├── Orders
  ├── Invoices
  └── Customers
──────────────────────────────────────────────
📦 Inventory
  ├── Dashboard
  ├── Products
  ├── Stock Movements
  ├── Transfers
  └── Warehouses
──────────────────────────────────────────────
💰 Accounting
  ├── Dashboard
  ├── Journal Entries
  ├── Trial Balance
  ├── Profit & Loss
  └── Balance Sheet
──────────────────────────────────────────────
🏭 Manufacturing
  ├── Dashboard
  ├── BOMs
  ├── Work Orders
  ├── Routings
  └── OEE
──────────────────────────────────────────────
👥 HR & Payroll
  ├── Employees
  ├── Departments
  ├── Payroll
  └── Leave
──────────────────────────────────────────────
📋 Projects
📞 Helpdesk
📈 Reports
──────────────────────────────────────────────
⚙ Settings                👤 User Menu (bottom)
```

### 2.2 Collapsed State (64px)

```
☰
──
📊
──
🛒
📦
💰
🏭
👥
──
📋
📞
📈
──
⚙
```

On hover, shows tooltip with module name.

---

## 3. Header Elements

```
Left:  ☰ (toggle sidebar)  |  RhinoKhata logo  |  Breadcrumb
Center: [Global Search... Ctrl+K] (omnisearch box)
Right:  🌙 (dark mode toggle)  |  🔔 (notification bell with badge)  |  Workspace switcher  |  👤 Avatar dropdown
```

### 3.1 Omnisearch

```
┌───────────────────────────────────────────────┐
│  🔍  Search orders, customers, products...    │
├───────────────────────────────────────────────┤
│  Recent Searches                               │
│    INV-0042 — Ram Steel Traders               │
│    Steel Pipe 2\" — Product                    │
│                                               │
│  Quick Actions                                 │
│    + Create Sales Order                       │
│    + New Customer                             │
│    Go to Dashboard                            │
└───────────────────────────────────────────────┘

Keyboard: Ctrl+K to open, ↓↑ to navigate, Enter to select
Search scope: All modules, full-text
```

### 3.2 Notification Center

```
┌───────────────────────────────────────────────┐
│  🔔  Notifications                     5 new  │
├───────────────────────────────────────────────┤
│  ● Order INV-0042 Confirmed        5 min ago  │
│  ● Leave request approved          1 hr ago   │
│  ● Stock alert: Steel Pipe low    2 hrs ago  │
│  ○ PO-0055 awaiting approval     1 day ago   │
│  ○ Invoice INV-0041 overdue      2 days ago  │
├───────────────────────────────────────────────┤
│  [View All Notifications]                     │
└───────────────────────────────────────────────┘

Types: success (green dot), warning (yellow), info (gray), critical (red)
Click: Navigates to relevant page
```

---

## 4. Breadcrumb

```
Dashboard > Sales > Orders > INV-2026-0042

Each segment is clickable.
Last segment is current page (not clickable, bold).
```

---

## 5. Page Layout Patterns

### 5.1 List Page

```
[PageHeader with title, subtitle, action buttons]
[FilterBar with search, filters, date range]
[DataTable with rows, pagination]
```

### 5.2 Detail Page

```
[PageHeader with back button, title, action buttons]
[Status bar: current status with timeline]
[Tab panel: Details | Items | Related | History]
  Tab 1: Form fields (read-only in view mode)
  Tab 2: Line items table
  Tab 3: Related records (payments, deliveries)
  Tab 4: Audit trail timeline
```

### 5.3 Form Page

```
[PageHeader with back button, title, Save/Cancel]
[FormPanel with sections, collapsible groups]
  Section 1: Header information
  Section 2: Line items (editable table)
  Section 3: Totals (auto-calculated)
  Section 4: Additional info (notes, attachments)
```

---

## 6. Responsive Breakpoints

| Breakpoint | Width | Layout |
|------------|-------|--------|
| Desktop | ≥1280px | Full sidebar + content |
| Small Desktop | ≥1024px | Full sidebar + content |
| Tablet | ≥768px | Collapsed sidebar + content |
| Mobile | <768px | Bottom nav + full-screen pages |

- All DataTables switch to card view on mobile
- Sidebar becomes bottom navigation on mobile
- Modals become full-screen on mobile
- Tables horizontal scroll on tablet

---

*End of Chapter 03: Layout & Navigation*
