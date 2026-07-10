# Chapter 10: Settings & Configuration UI

> **Volume 6:** UI/UX Design Specification  
> **Chapter:** 10 of 12  
> **Est. Pages:** 25  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. Settings Shell

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Settings                                                        [Search] │
├──────────────────────────────┬─────────────────────────────────────────────┤
│  Profile & Access          │  Content                                    │
│  ─────────────────────────┤                                            │
│  • Workspace              │  Configure workspace identity and roles.   │
│  • Profile               │                                             │
│  • Users & Roles         │                                             │
│  • Permissions           │                                             │
│  • Audit Preferences     │                                             │
│                            │                                             │
│  System                    │                                             │
│  • Appearance            │                                             │
│  • Language & Locale    │                                             │
│  • Sync & Offline Mode  │                                             │
│  • Integrations          │                                             │
│                            │                                             │
│  Business                  │                                             │
│  • Tax & Billing        │                                             │
│  • Warehouses           │                                             │
│  • Manufacturing        │                                             │
│  • Payment Methods     │                                             │
└────────────────────────────┴─────────────────────────────────────────────┘
```

---

## 2. Workspace Settings

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Settings / Workspace Settings                       [Save] [Reset]       │
├────────────────────────────────────────────────────────────────────────────┤
│  Organization Name:        [ RhinoKhata Labs                  ▼ ]        │
│  Company Address:          [........................................]       │
│  PAN/VAT ID:               [123456789]                                  │
│  Timezone:                [ Kathmandu (GMT+5:45) ▼ ]                     │
│  Currency:                [ NPR ▼ ]                                      │
│  Fiscal Year Starts:      [ 2026-07-16 ▼ ]                                │
├────────────────────────────────────────────────────────────────────────────┤
│  Default Document Series                                                  │
│  • Sales Invoice:    [ INV-{YYYY}-{SEQ} ▼ ]                              │
│  • Purchase Order:   [ PO-{YYYY}-{SEQ}  ▼ ]                              │
│  • Journal Entry:    [ JE-{YYYY}-{SEQ}  ▼ ]                              │
├────────────────────────────────────────────────────────────────────────────┤
│  [Generate Sample Codes]                                                 │
└────────────────────────────────────────────────────────────────────────────┘
```

**Feedback rules:**
- Save button enabled only when form is dirty.
- Show toast: “Workspace settings updated” + link to “View Audit Log”.
- Prevent series format collisions with validation message near input.

---

## 3. Appearance (Theme) & Accessibility Preferences

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Settings / Appearance                                   [Save]            │
├────────────────────────────────────────────────────────────────────────────┤
│  Theme: [ Light ▼ ]  Auto: [✓ System]                                    │
│  Primary Color: [ #1A3C5E ]  (read-only — from Design System)             │
│  Font Size: [ 100% ▼ ]                                                  │
│  Reduce Motion: [✓ Enable ]                                             │
│  High Contrast Mode: [  Toggle  ]                                         │
├────────────────────────────────────────────────────────────────────────────┤
│  Preview
│  ┌───────────────────────┐                                               │
│  │ Primary Button        │   (disabled/enabled states)                │
│  └───────────────────────┘                                               │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Language & Locale

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Settings / Language & Locale                              [Save]          │
├────────────────────────────────────────────────────────────────────────────┤
│  Display Language: [ English ▼ ]                                         │
│  Secondary Language: [ Nepali (Preview) ▼ ]                               │
│  Date Format: [ DD MMM YYYY ▼ ]                                          │
│  Number Format: [ 1,23,456.78 ▼ ]                                        │
│  Tax Rounding: [ Round to nearest paisa ▼ ]                               │
├────────────────────────────────────────────────────────────────────────────┤
│  Test string: “Order INV-2026-0042 is Confirmed”                         │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Sync & Offline Mode

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Settings / Sync & Offline Mode                         [Save]           │
├────────────────────────────────────────────────────────────────────────────┤
│  Offline Mode: [✓ Enabled]                                               │
│  Sync Strategy: [ Auto ▼ ]                                                │
│  Queue Limit:   [ 500 changes ▼ ]                                        │
│  Conflict Handling:                                                      │
│   - [ Last write wins ▼ ]                                                 │
│   - [ Prompt on conflict ]                                               │
├────────────────────────────────────────────────────────────────────────────┤
│  Sync Health                                                       [Test]  │
│  • Last sync: 2m ago  │ Status: ● Healthy                                │
│  • Pending changes: 3 │ ETA: ~20s                                        │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Tax & Billing Configuration

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Settings / Tax & Billing                               [Save]           │
├────────────────────────────────────────────────────────────────────────────┤
│  Default Tax Scheme: [ Standard VAT 13% ▼ ]                              │
│  Apply Tax To: [ Line total ▼ ]                                          │
│  Withholding: [ Enable ▼ ]                                               │
│  Rounding Rule: [ Paisa rounding ▼ ]                                      │
├────────────────────────────────────────────────────────────────────────────┤
│  Sample Calculation                                                       │
│  Item: ₹10,000  Tax: 13%  → Total: ₹11,300                              │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 7. Payment Methods Configuration

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Settings / Payment Methods                             [Save]           │
├────────────────────────────────────────────────────────────────────────────┤
│  Enabled Methods                                                      │
│  ┌───────────────────────────────┐  ┌───────────────────────────────┐     │
│  │  [✓] Cash                    │  │  [✓] Card (Gateway)          │     │
│  │  QR: [ Enabled ]            │  │  Provider: [ eSewa ▼ ]        │     │
│  └───────────────────────────────┘  └───────────────────────────────┘     │
│                                                                        │
│  Bank Accounts (for transfers)
│  • Nabil Bank ****4521  [Edit] [Deactivate]                              │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 8. Empty/Loading/Error States

| State | Message | CTA |
|-------|---------|-----|
| Loading | “Loading settings…” | — |
| No integrations | “No integrations configured yet.” | [Add Integration] |
| Save error | “Could not save. Check your connection and try again.” | [Retry] |
| Permission denied | “You don’t have permission to update settings.” | [Go to Dashboard] |

---

*End of Chapter 10: Settings & Configuration UI*

