# Chapter 02: Core Domain Collections

> **Volume 4:** Database Design & ERD  
> **Chapter:** 02 of 13  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. workspaces

Multi-tenant workspace/organization record.

```
┌─────────────────────────────────────────────────────────────┐
│ workspaces                                                    │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId  (PK, auto)                   │
│ id                   : string   (unique, "wks-xxx")          │
│ name                 : string   (required)                    │
│ category             : string   (enum: manufacturing,        │
│                                  trading, service, retail,   │
│                                  construction, wholesale,    │
│                                  transportation, education,  │
│                                  healthcare, hospitality,    │
│                                  technology, non_profit,     │
│                                  government, other)          │
│ country              : string   (ISO code)                    │
│ timezone             : string   (IANA, e.g. Asia/Kathmandu)  │
│ locale               : string   ("ne-NP", "en-US")           │
│ plan                 : string   ("starter", "growth",         │
│                                  "enterprise", "msp")        │
│ status               : string   ("active", "suspended",       │
│                                  "trialing", "expired",       │
│                                  "deleted")                  │
│ subscriptionStatus   : string   (optional)                    │
│ ownerUserId          : string   (ref → users.id)             │
│ billingEmail         : string   (optional)                    │
│ billingCycle         : string   ("monthly", "annual")         │
│ trialEndsAt          : ISODate  (optional)                    │
│ planStartedAt        : ISODate  (optional)                    │
│ createdAt            : ISODate                                 │
│ updatedAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘

Indexes:
  { id: 1 }                              unique
  { plan: 1, status: 1 }
  { country: 1, timezone: 1 }
```

## 2. users

User accounts tied to a workspace.

```
┌─────────────────────────────────────────────────────────────┐
│ users                                                         │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId  (PK, auto)                   │
│ id                   : string   (unique, "usr-xxx")          │
│ workspaceId          : string   (ref → workspaces.id)        │
│ roleId               : string   (ref → roles.id)             │
│ name                 : string                                 │
│ email                : string                                 │
│ emailNormalized      : string   (lowercase, unique per wks)   │
│ role                 : string   ("owner", "admin",            │
│                                  "manager", "user",           │
│                                  "readonly")                  │
│ status               : string   ("active", "invited",         │
│                                  "suspended", "deleted")     │
│ passwordSalt         : string                                 │
│ passwordHash         : string                                 │
│ isEmailVerified      : boolean  (default: false)              │
│ totpSecret           : string   (optional, MFA)               │
│ totpEnabled          : boolean  (default: false)              │
│ locale               : string   (optional)                    │
│ createdAt            : ISODate                                 │
│ updatedAt            : ISODate                                 │
│ profilePicture       : string   (URL, optional)               │
│ lastLoginAt          : ISODate  (optional)                    │
└─────────────────────────────────────────────────────────────┘

Indexes:
  { id: 1 }                              unique
  { emailNormalized: 1 }                 unique
  { workspaceId: 1, role: 1 }
  { status: 1 }
```

## 3. sessions

Authentication sessions (JWT token tracking).

```
┌─────────────────────────────────────────────────────────────┐
│ sessions                                                      │
├─────────────────────────────────────────────────────────────┤
│ accessTokenHash       : string   (PK, SHA-256 of JWT)        │
│ refreshTokenHash      : string   (SHA-256)                    │
│ userId                : string   (ref → users.id)            │
│ workspaceId           : string   (ref → workspaces.id)       │
│ expiresAt             : ISODate  (access token expiry)        │
│ refreshExpiresAt      : ISODate  (refresh token expiry)       │
│ userAgent             : string   (optional)                    │
│ ipAddress             : string   (optional)                    │
│ deviceFingerprint     : string   (optional)                    │
│ createdAt             : ISODate                                 │
│ revokedAt             : ISODate  (null if active)              │
└─────────────────────────────────────────────────────────────┘

Indexes:
  { accessTokenHash: 1 }               unique
  { expiresAt: 1 }                     TTL (auto-delete expired)
  { userId: 1 }
```

## 4. roles

RBAC role definitions per workspace.

```
┌─────────────────────────────────────────────────────────────┐
│ roles                                                         │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId  (PK, auto)                   │
│ id                   : string   (unique, "role-xxx")         │
│ workspaceId          : string   (ref → workspaces.id)        │
│ name                 : string   ("Admin", "Sales Manager")    │
│ slug                 : string   (unique per workspace)        │
│ description          : string   (optional)                    │
│ systemRole           : boolean  (true for built-in roles)     │
│ permissions          : string[]  (e.g. ["sales.*",            │
│                                       "inventory.read"])      │
│ createdAt            : ISODate                                 │
│ updatedAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘

Indexes:
  { id: 1 }                              unique
  { workspaceId: 1, slug: 1 }            unique compound
```

## 5. settings

Workspace-level configuration (1:1 with workspace).

```
┌─────────────────────────────────────────────────────────────┐
│ settings                                                      │
├─────────────────────────────────────────────────────────────┤
│ workspaceId           : string   (PK, ref → workspaces.id)   │
│ businessName          : string                                 │
│ currency              : string   ("NPR", "USD", "INR")        │
│ language              : string   ("en", "ne")                 │
│ timezone              : string   (IANA)                       │
│ fiscalYearStart       : string   ("Shrawan", "April")         │
│ taxRate               : decimal   (13.0 for Nepal VAT)        │
│ invoicePrefix         : string   ("INV-")                     │
│ receiptFooter         : string   (optional)                    │
│ compactTables         : boolean  (default: false)             │
│ lowStockAlerts        : boolean  (default: true)              │
│ twoFactorEnabled      : boolean  (default: false)             │
│ dateFormat            : string   ("BS", "AD")                  │
│ updatedAt             : ISODate                                 │
└─────────────────────────────────────────────────────────────┘
```

## 6. platform_admins

SaaS platform administrators (cross-workspace).

```
┌─────────────────────────────────────────────────────────────┐
│ platform_admins                                               │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId                               │
│ id                   : string   (unique)                      │
│ name                 : string                                 │
│ email                : string                                 │
│ emailNormalized      : string   (unique)                      │
│ role                 : string   ("superadmin", "support",      │
│                                  "analyst")                   │
│ status               : string   ("active", "suspended")       │
│ permissions          : string[]  (platform-level)             │
│ passwordSalt         : string                                 │
│ passwordHash         : string                                 │
│ createdAt            : ISODate                                 │
│ updatedAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘
```

## 7. platform_feature_flags

Feature flags for platform-level rollout control.

```
┌─────────────────────────────────────────────────────────────┐
│ platform_feature_flags                                        │
├─────────────────────────────────────────────────────────────┤
│ _id                  : ObjectId                               │
│ id                   : string   (unique)                      │
│ name                 : string   ("multi-currency")            │
│ description          : string                                 │
│ area                 : string   ("accounting", "inventory")    │
│ enabled              : boolean                                │
│ rollout              : decimal   (0.0 to 1.0, % of workspaces)│
│ risk                 : string   ("low", "medium", "high")      │
│ createdAt            : ISODate                                 │
│ updatedAt            : ISODate                                 │
└─────────────────────────────────────────────────────────────┘
```

## 8. entity_relationships (Reference Map)

```
workspaces (1) ──────< (N) users          (workspaceId on users)
workspaces (1) ──────< (N) roles          (workspaceId on roles)
workspaces (1) ─────── (1) settings       (workspaceId as PK on settings)
users       (1) ──────< (N) sessions      (userId on sessions)
users       (1) ──────< (N) password_reset_tokens (userId)
workspaces (1) ──────< (N) records        (workspaceId on records — all business data)
```

---

*End of Chapter 02: Core Domain Collections*
