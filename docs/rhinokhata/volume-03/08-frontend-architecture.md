# Chapter 08: Frontend Architecture (Next.js)

> **Volume 3:** System Architecture & Microservices  
> **Chapter:** 08 of 13  
> **Est. Pages:** 35  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Application Overview

The RhinoKhata web application is built with Next.js 14+ using the App Router. It serves as the primary interface for desktop and tablet users, providing the full ERP dashboard experience.

## 2. Architecture

### 2.1 High-Level Structure

```
nextjs-app/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── (auth)/             # Login, register, MFA routes
│   │   ├── (dashboard)/        # Authenticated app shell
│   │   │   ├── sales/          # Sales module pages
│   │   │   ├── inventory/      # Inventory module pages
│   │   │   ├── accounting/     # Accounting module pages
│   │   │   └── ...             # Other module pages
│   │   └── api/                # BFF API routes (thin proxies)
│   ├── components/             # Shared UI components
│   │   ├── ui/                 # Primitives (Button, Input, Table, Modal)
│   │   ├── forms/              # Form components
│   │   ├── layout/             # Shell, sidebar, header
│   │   └── charts/             # Chart components (Recharts)
│   ├── lib/                    # Utilities
│   │   ├── api/                # API client (fetch wrapper)
│   │   ├── auth/               # Auth helpers
│   │   ├── hooks/              # Custom React hooks
│   │   └── utils/              # Formatting, validation
│   ├── stores/                 # Zustand client state
│   ├── types/                  # TypeScript type definitions
│   └── styles/                 # Global styles, Tailwind config
├── public/                     # Static assets
└── config/                     # App configuration
```

### 2.2 Rendering Strategy

| Page Type | Strategy | Rationale |
|-----------|----------|-----------|
| Login, Register, MFA | Client-side | Interactive forms |
| Dashboard shell | Client-side | Real-time data, user-specific |
| Module pages (list/detail) | Client-side | CRUD operations |
| Public eCommerce storefront | ISR (revalidate: 60s) | SEO, product catalog |
| Marketing / Landing pages | SSR | SEO, static content |
| Reports (generated) | SSR with streaming | Large data loads |

### 2.3 Component Architecture

```
Pages (App Router)
    │
    ├── Page Component (server component — minimal logic)
    │       │
    │       └── ModuleLayout (layout with sidebar, header)
    │               │
    │               └── Feature Components (client components)
    │                       ├── DataTable              (reads: TanStack Query)
    │                       ├── CreateOrderForm        (writes: mutation)
    │                       ├── OrderDetailCard         (reads: TanStack Query)
    │                       ├── StatusBadge             (pure display)
    │                       └── ActionButtons           (writes: mutation)
    │
    └── Shared Components (reusable across modules)
            ├── PageHeader
            ├── SearchInput
            ├── FilterBar
            ├── ConfirmDialog
            └── Toast / Notification
```

## 3. State Management

### 3.1 State Layers

| State Type | Tool | Scope |
|-----------|------|-------|
| **Server State** | TanStack Query (React Query) | API data: products, orders, customers |
| **Client State** | Zustand | UI state: sidebar open, selected filters, form drafts |
| **Form State** | React Hook Form + Zod | Form inputs, validation |
| **URL State** | useSearchParams | Filters, pagination, sort in URL |
| **Auth State** | Zustand (persisted) | Current user, token, workspace |

### 3.2 TanStack Query Configuration

```typescript
// Query client defaults
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,       // 30 seconds before refetch
      gcTime: 5 * 60_000,      // 5 minutes in cache
      retry: 2,                 // Retry twice on failure
      refetchOnWindowFocus: false,  // Don't refetch on tab switch
    },
  },
});
```

### 3.3 API Client

```typescript
// Centralized API client with interceptors
class ApiClient {
  private baseUrl: string;
  
  async get<T>(path: string, params?: Record<string, string>): Promise<T> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}${path}?${new URLSearchParams(params)}`, {
      headers: { Authorization: `Bearer ${token}`, 'X-Workspace-Id': workspaceId },
    });
    if (!response.ok) throw new ApiError(response.status, await response.json());
    return response.json();
  }
  
  async post<T>(path: string, data: unknown): Promise<T> { /* ... */ }
  async patch<T>(path: string, data: unknown): Promise<T> { /* ... */ }
  async delete(path: string): Promise<void> { /* ... */ }
}
```

## 4. Route Design

### 4.1 Route Structure

```
/dashboard                     → App shell redirect
/sales/orders                  → Order list
/sales/orders/new              → Create order form
/sales/orders/:id              → Order detail
/sales/orders/:id/edit         → Edit order
/sales/quotes                  → Quote list
/inventory/products            → Product list
/inventory/products/:id        → Product detail
/accounting/journal            → Journal entries
/accounting/trial-balance      → Trial balance
/reports/sales                 → Sales report
/settings/company              → Company settings
```

### 4.2 Navigation Structure

```
Sidebar (collapsible):
├── Dashboard
├── Sales
│   ├── Dashboard
│   ├── Quotations
│   ├── Orders
│   ├── Invoices
│   └── Customers
├── Inventory
│   ├── Dashboard
│   ├── Products
│   ├── Stock Movements
│   ├── Transfers
│   └── Warehouses
├── Accounting
│   ├── Dashboard
│   ├── Journal Entries
│   ├── Trial Balance
│   ├── Profit & Loss
│   └── Balance Sheet
├── Manufacturing
├── HR
├── Reports
└── Settings
```

## 5. Performance Optimization

### 5.1 Bundle Strategy

```javascript
// next.config.js
const config = {
  // Route-based code splitting (default in App Router)
  
  // Optimize packages
  transpilePackages: ['@rhinokhata/ui', '@rhinokhata/utils'],
  
  // Tree-shakeable imports
  modularizeImports: {
    'lucide-react': { transform: 'lucide-react/dist/esm/icons/{{member}}' },
    'date-fns': { transform: 'date-fns/{{member}}' },
    'recharts': { transform: 'recharts/es6/{{member}}' },
  },
};
```

### 5.2 Data Fetching Patterns

```typescript
// 1. Prefetch on hover (predictive loading)
const prefetchOrders = () => {
  queryClient.prefetchQuery({
    queryKey: ['orders', filters],
    queryFn: () => api.get('/sales/orders', filters),
  });
};

// 2. Infinite scroll for large lists
function OrderList() {
  const { data, fetchNextPage, hasNextPage } = useInfiniteQuery({
    queryKey: ['orders'],
    queryFn: ({ pageParam }) => api.get('/sales/orders', { cursor: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });
}

// 3. Optimistic updates for mutations
const mutation = useMutation({
  mutationFn: (order) => api.patch(`/sales/orders/${order.id}`, order),
  onMutate: async (order) => {
    await queryClient.cancelQueries(['orders', order.id]);
    const previous = queryClient.getQueryData(['orders', order.id]);
    queryClient.setQueryData(['orders', order.id], { ...previous, ...order });
    return { previous };
  },
  onError: (err, order, context) => {
    queryClient.setQueryData(['orders', order.id], context.previous);
  },
});
```

## 6. Shared UI Component Library

### 6.1 Component Hierarchy

```
@rhinokhata/ui
├── primitives/          (shadcn/ui based)
│   ├── Button, Input, Select, Checkbox
│   ├── Table, DataTable
│   ├── Modal, Drawer, Popover
│   ├── Card, Tabs, Accordion
│   └── Toast, Alert, Badge
├── composables/         (business-oriented)
│   ├── PageHeader (title, actions, breadcrumb)
│   ├── SearchInput (with debounce)
│   ├── FilterBar (multi-field filter)
│   ├── StatusBadge (color-coded status)
│   └── ActionMenu (three-dot menu)
├── forms/
│   ├── FormField (label + error + input)
│   ├── ProductPicker (search + select)
│   ├── CustomerPicker
│   └── AddressForm
└── charts/
    ├── LineChart, BarChart, PieChart
    ├── KPICard
    └── GaugeChart
```

### 6.2 Theme & Styling

- **Framework**: Tailwind CSS v3
- **Component Base**: shadcn/ui (Radix primitives + Tailwind)
- **Dark Mode**: CSS class-based toggle (`dark` class on `<html>`)
- **RTL Support**: Nepali language RTL via `dir="rtl"` attribute

---

*End of Chapter 08: Frontend Architecture*
