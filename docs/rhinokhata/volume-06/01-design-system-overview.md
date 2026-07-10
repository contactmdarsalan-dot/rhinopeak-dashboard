# Chapter 01: Design System Overview

> **Volume 6:** UI/UX Design Specification  
> **Chapter:** 01 of 12  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Design Principles

| Principle | Description |
|-----------|-------------|
| **Clarity** | Every screen has a single primary purpose. Users should know where they are and what to do next. |
| **Efficiency** | Power users can perform common tasks in 2-3 clicks. Keyboard shortcuts for frequent actions. |
| **Consistency** | Same pattern for same action across all modules. One table component, one form pattern. |
| **Feedback** | Every action shows immediate feedback (toast, status change, animation). |
| **Offline-first** | UI works without internet. Queue indicators show sync status. |
| **Enterprise-ready** | Handles large data sets (100K+ rows) with pagination, virtual scrolling, and progressive loading. |

---

## 2. Design Tokens

> **Source of truth:** This chapter is the canonical design token reference. Volume 2 Module 03 (UI Design System) mirrors these values for SRS traceability.

### 2.1 Color System

```
Primary:       #1A3C5E  (RhinoKhata Navy) — Buttons, links, active states, navigation
Primary Light: #DBEAFE  (Blue 100)         — Selected rows, backgrounds
Primary Dark:  #1E3A5F                    — Headers, nav bars
Accent:        #E8541A  (Orange)          — CTAs, upgrade prompts, alerts

Success:       #059669  (Emerald 600) — Positive, confirmed, paid
Warning:       #D97706  (Amber 600) — Pending, warning, attention
Danger:        #DC2626  (Red 600)   — Errors, cancelled, overdue
Info:          #0284C7  (Sky 600)   — Informational, system messages

Neutral:
  Background:  #F9FAFB  (Gray 50)
  Surface:     #FFFFFF
  Border:      #E5E7EB  (Gray 200)
  Text Primary:#111827  (Gray 900)
  Text Secondary:#6B7280 (Gray 500)
  Text Muted:  #9CA3AF  (Gray 400)
```

### 2.2 Typography

```
Font Family: Inter (sans-serif)

Headings:
  H1: 24px / 32px  Bold
  H2: 20px / 28px  Semi-bold
  H3: 16px / 24px  Semi-bold
  H4: 14px / 20px  Medium

Body:
  Body Large:   16px / 24px  Regular
  Body:         14px / 20px  Regular
  Body Small:   12px / 16px  Regular

Monospace (code, tables, numbers):
  Mono:         13px / 20px  Regular  (JetBrains Mono)
```

### 2.3 Spacing Scale

```
Space 0:   0px
Space 1:   4px
Space 2:   8px
Space 3:   12px
Space 4:   16px
Space 5:   20px
Space 6:   24px
Space 8:   32px
Space 10:  40px
Space 12:  48px
Space 16:  64px
```

### 2.4 Border Radius

```
Sm:   4px   — Badges, small tags
Md:   6px   — Cards, modal dialogs
Lg:   8px   — Buttons, inputs
Xl:   12px  — Dropdowns, popovers
Full: 9999px — Avatars, pills
```

### 2.5 Shadows

```
Sm:   0 1px 2px rgba(0,0,0,0.05)      — Cards, panels
Md:   0 4px 6px rgba(0,0,0,0.07)      — Dropdowns, modals
Lg:   0 10px 15px rgba(0,0,0,0.1)     — Sidebar, dialogs
Xl:   0 20px 25px rgba(0,0,0,0.15)    — Toast notifications
```

---

## 3. Dark Mode

All tokens have dark mode equivalents:

```
Dark Background:  #111827  (Gray 900)
Dark Surface:     #1F2937  (Gray 800)
Dark Border:      #374151  (Gray 700)
Dark Text:        #F3F4F6  (Gray 100)

Toggle: System preference + manual override
Persisted: User preference stored in settings
```

---

## 4. Iconography

- **Library:** Lucide React (open source, consistent)
- **Size:** 16px (inline), 20px (buttons), 24px (nav icons), 32px+ (empty states)
- **Style:** Outline, 1.5px stroke, rounded caps
- **Custom:** RhinoKhata logo, Nepal flag icons, payment method icons

---

## 5. Accessibility

| Requirement | Standard |
|-------------|----------|
| Color contrast | WCAG AA (4.5:1 for text, 3:1 for large text) |
| Keyboard navigation | Full tab order, enter/space for actions, escape for close |
| Focus indicators | Visible 2px ring on all interactive elements |
| Screen reader | ARIA labels on all controls, semantic HTML |
| Touch targets | Minimum 44x44px for mobile touch targets |
| Reduced motion | `prefers-reduced-motion` disables animations |
| Font scaling | Supports 200% browser zoom without breakage |

---

*End of Chapter 01: Design System Overview*
