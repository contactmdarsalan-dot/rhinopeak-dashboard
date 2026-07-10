# Chapter 13: Publishing to Marketplace

## Document Control

| Metadata | Value |
|---|---|
| **Document ID** | RHD-V7-CH13 |
| **Status** | Draft v1.0 |
| **Last Updated** | 2026-07-03 |

---

## 1. Overview

The Rhino Marketplace is a plugin registry where developers publish plugins and tenants discover and install them. This chapter covers preparing, packaging, publishing, and versioning plugins for the marketplace.

---

## 2. Plugin Package Structure

A packaged plugin is a `.zip` file with a standard layout:

```
inventory-v1.2.0.zip
├── plugin.json
├── __init__.py
├── models.py
├── api.py
├── tasks.py
├── signals.py
├── reports.py
├── ai/
│   └── skills.py
├── pages/
│   ├── index.tsx
│   ├── products.tsx
│   ├── stock.tsx
│   └── reports.tsx
├── migrations/
│   ├── 0001_initial.py
│   ├── 0002_add_batch_number.py
│   └── 0003_add_price_history.py
├── static/
│   ├── icon.svg
│   └── screenshots/
│       ├── products-list.png
│       └── stock-movement.png
├── tests/
│   ├── test_models.py
│   ├── test_api.py
│   ├── test_events.py
│   └── test_permissions.py
└── README.md
```

---

## 3. Versioning

Plugins follow [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`):

| Increment | When |
|---|---|
| **MAJOR** | Breaking API changes, incompatible manifest changes |
| **MINOR** | New features, backward-compatible |
| **PATCH** | Bug fixes, performance improvements |

### Version Constraints

Dependencies in `plugin.json` use semver ranges:

```json
{
  "dependencies": {
    "core": ">=1.0.0",
    "accounting": ">=2.0.0 <3.0.0"
  }
}
```

---

## 4. Packaging

### Using `rhino-cli`

```bash
# Package a plugin for marketplace
rhino plugin package inventory

# Output: build/inventory-v1.2.0.zip

# Package with signing
rhino plugin package inventory --sign --key ~/.rhino/signing.key
```

### Package Contents Validation

The packaging process validates:

1. **Manifest**: Valid JSON Schema, all required fields present
2. **Dependencies**: All referenced plugins exist in registry
3. **Permissions**: No duplicate IDs across plugins
4. **Menu**: No circular parent references
5. **API**: All referenced permissions exist
6. **Tests**: Test suite passes
7. **Version**: Not previously published with same version

---

## 5. Publishing

### Marketplace API

```bash
# Publish to marketplace
rhino marketplace publish build/inventory-v1.2.0.zip

# Update existing plugin
rhino marketplace update inventory --version 1.3.0

# Deprecate a version
rhino marketplace deprecate inventory --version 1.0.0 --reason "Security vulnerability"
```

### Publication Flow

```
Developer                    Marketplace                     Store
    │                             │                            │
    ├── Package plugin ──────────►│                            │
    │                             │                            │
    │                             ├── Validate manifest        │
    │                             ├── Check for duplicates     │
    │                             ├── Scan for malware (TBD)   │
    │                             ├── Run test suite           │
    │                             │                            │
    │◄────────────────────────────┤ Return package_id, URL     │
    │                             │                            │
    │                             │                            │
    │                             │◄── Tenant searches ────────┤
    │                             │    marketplace/            │
    │                             │                            │
    │                             ├── Return plugin details    │
    │                             │    screenshots, versions   │
    │                             │                            │
    │                             │◄── Tenant installs ───────┤
    │                             │    plugin/inventory        │
    │                             │                            │
    │                             ├── Record installation      │
    │                             ├── Increment install count  │
    │                             │                            │
```

---

## 6. Developer Requirements

To publish on the Rhino Marketplace, a developer must:

1. **Register** — Create a developer account
2. **Verify identity** — Email + phone verification
3. **Agree to terms** — Accept marketplace terms of service
4. **Add payment info** — For monetized plugins (optional)

### Developer Profile

```
Developer Console
├── Dashboard
│   ├── Total installs
│   ├── Active installations
│   ├── Revenue (if monetized)
│   └── Ratings & reviews
├── My Plugins
│   ├── inventory v1.2.0 (published)
│   ├── inventory v1.3.0-beta (draft)
│   └── purchasing v1.0.0 (under review)
├── Analytics
│   ├── Installs over time
│   ├── Version adoption
│   └── Error reports
└── Settings
    ├── Profile
    ├── Payout info
    └── API keys
```

---

## 7. Marketplace Listing Fields

When publishing, developers provide:

| Field | Required | Description |
|---|---|---|
| `name` | Yes | Plugin display name |
| `short_description` | Yes | One-line description (max 120 chars) |
| `long_description` | No | Full README rendered as markdown |
| `category` | Yes | `inventory`, `accounting`, `sales`, `hr`, etc. |
| `tags` | No | Search keywords |
| `screenshots` | Yes | Min 2, max 8 screenshots (1920x1080) |
| `icon` | Yes | Plugin icon (512x512, SVG or PNG) |
| `pricing` | Yes | `free`, `paid`, `freemium` |
| `price` | If paid | Monthly or one-time price in NPR/USD |
| `support_url` | No | Issue tracker or support page |
| `website` | No | Developer website |
| `compatibility` | Yes | Tested Rhino Khata versions |

---

## 8. Plugin Review Process

```
Submit ──► Automated checks ──► Manual review ──► Published
  │             │                     │
  │     ┌───────┴───────┐            │
  │     │ Manifest      │            │
  │     │ Malware scan  │            │
  │     │ Tests         │            │
  │     │ Dependencies  │            │
  │     └───────────────┘            │
  │                                  │
  │     ┌────────────────────────────┘
  │     │
  │     ├── Code quality review
  │     ├── Security review
  │     ├── Performance review
  │     └── UX review
  │
  ▼
Rejected (with reason)
```

---

## 9. Plugin Monetization

| Model | Description | Platform Fee |
|---|---|---|
| **Free** | No cost | 0% |
| **Paid (one-time)** | Single payment per workspace | 20% |
| **Paid (subscription)** | Monthly/yearly per workspace | 20% |
| **Freemium** | Free tier + paid features | 15% |

---

## 10. Installing from Marketplace

### Via CLI

```bash
# Search marketplace
rhino marketplace search inventory

# View plugin details
rhino marketplace show inventory

# Install from marketplace
rhino plugin install inventory --from-marketplace

# Install specific version
rhino plugin install inventory@1.2.0 --from-marketplace
```

### Via Web UI

```
Settings → Plugins → Marketplace
  ├── Search for "inventory"
  ├── View details, screenshots, reviews
  ├── Click "Install"
  │
  ├── Dependency check
  │   ├── ✅ Core >= 1.0.0
  │   └── ✅ Accounting >= 2.0.0
  │
  ├── Permission review
  │   ├── inventory.product.view
  │   ├── inventory.product.create
  │   ├── inventory.stock.view
  │   ├── inventory.stock.adjust
  │   └── inventory.report.view
  │
  └── Confirm → Install → Enable
```

---

*End of Chapter 13 — Publishing to Marketplace*
