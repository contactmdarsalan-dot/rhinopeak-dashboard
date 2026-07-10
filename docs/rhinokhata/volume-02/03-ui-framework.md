# Module 3: UI Framework & Navigation

## Document Control

| Metadata | Value |
|---|---|
| **Module ID** | RHD-V2-M03 |
| **Status** | Draft v1.0 |
| **Priority** | P0 — Critical |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The UI Framework module defines the shared layout, navigation, and interaction patterns used across all RhinoKhata modules. Built on Next.js 16 App Router with Tailwind CSS 4 and shadcn/ui primitives.

---

## 2. Functional Requirements

### FR-01: Application Shell
- Top navigation bar with workspace switcher, search, notifications, user menu
- Left sidebar with module navigation (collapsible)
- Main content area
- Right panel (optional) for contextual details

### FR-02: Module Navigation
- Grouped navigation by domain (Sales, Operations, Finance, Settings)
- Each module has a home page, list view, detail view
- Breadcrumbs for depth >2 levels

### FR-03: Search (Global)
- `Cmd+K` / `Ctrl+K` command palette
- Search across: customers, products, invoices, POs, work orders, settings
- Recent searches shown
- Keyboard-navigable results

### FR-04: Quick Actions
- "Quick Add" floating button (bottom-right on mobile, top-right on desktop)
- Common actions: New Invoice, New Customer, New Product, New Work Order

### FR-05: Notification Center
- Bell icon in top nav with unread count badge
- Notification types: payment received, invoice overdue, low stock, approval needed, work order completed
- Mark as read / mark all as read
- Click navigates to relevant record

### FR-06: Responsive Layout
- Desktop: sidebar visible (collapsible), full-width content
- Tablet: sidebar collapsed by default, slide-out drawer
- Mobile: bottom tab navigation, full-screen modals for forms

### FR-07: Theme Support
- Light and dark mode
- System preference detection
- Per-workspace theme setting (future: custom branding)

---

## 3. Business Rules

| BR-ID | Rule |
|---|---|
| BR-01 | Sidebar shows only modules enabled by the workspace's plan and feature flags. |
| BR-02 | Search results are scoped to the user's permissions. |
| BR-03 | First sidebar group is always "Home" (Dashboard). |
| BR-04 | Mobile bottom nav shows max 5 tabs; remaining navigation is in a "More" menu. |

---

## 4. Data Model

UI state is managed client-side via Zustand store. No server-side data model required for this module.

### Zustand Store Shape

```typescript
interface UIState {
  sidebarOpen: boolean;
  activeModule: string;
  searchQuery: string;
  searchResults: SearchResult[];
  notifications: Notification[];
  theme: 'light' | 'dark' | 'system';
  quickAddOpen: boolean;
}
```

---

## 5. User Interface Requirements

### UI-01: Desktop Layout
```
┌─────────────────────────────────────────────────────┐
│ Top Nav: Logo | Search | WS Switcher | Notif | User │
├──────────┬──────────────────────────────────────────┤
│ Sidebar  │                                          │
│ ──────── │          Main Content                    │
│ Home     │                                          │
│ Sales    │                                          │
│ Ops      │                                          │
│ Finance  │                                          │
│ Settings │                                          │
│          │                                          │
│ Collapse │                                          │
└──────────┴──────────────────────────────────────────┘
```

### UI-02: Mobile Layout
```
┌─────────────────────┐
│ Top Nav: Back | Title │
├───────────────────────┤
│                       │
│    Main Content       │
│    (Full Width)       │
│                       │
├───────────────────────┤
│ Home | Sales | +Add | More │
└───────────────────────┘
```

---

## 6. Permissions

Navigation items are filtered based on role permissions. Users see only modules they have access to.

---

## 7. Performance Requirements

| Metric | Target |
|---|---|
| Page load (P50) | <1.5s |
| Page load (P95) | <3s |
| Navigation transition | <300ms |
| Search response (P95) | <500ms |
| Lighthouse performance score | >90 |

---

*End of Module 3 — UI Framework & Navigation*
