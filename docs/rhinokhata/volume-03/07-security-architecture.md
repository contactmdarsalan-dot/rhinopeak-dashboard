# Chapter 07: Security Architecture

> **Volume 3:** System Architecture & Microservices  
> **Chapter:** 07 of 13  
> **Est. Pages:** 40  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Security Principles

| Principle | Application |
|-----------|-------------|
| **Defense in Depth** | Multiple security layers: network, transport, application, data |
| **Least Privilege** | Every user and service has minimum required permissions |
| **Zero Trust** | No implicit trust; every request authenticated and authorized |
| **Never Trust, Always Verify** | All inputs validated, all outputs encoded |
| **Secure by Default** | Security controls enabled out of the box |
| **Fail Secure** | On error, deny access rather than grant |

## 2. Authentication

### 2.1 Layered Auth Model

```
Layer 1: Network
    ├── TLS 1.3 for all traffic
    ├── mTLS for service-to-service
    └── IP whitelist for admin endpoints

Layer 2: Gateway
    ├── JWT validation
    ├── API key validation (server-to-server)
    └── Rate limiting

Layer 3: Application
    ├── Session verification
    ├── MFA (TOTP)
    ├── Device fingerprinting
    └── Anomaly detection (geolocation, time)
```

### 2.2 JWT Token Format

```json
// Header
{
  "alg": "RS256",
  "typ": "JWT",
  "kid": "key-v1"
}

// Payload (access token)
{
  "sub": "usr-001",
  "wks": "wks-001",
  "role": "admin",
  "permissions": ["sales.*", "inventory.*"],
  "iat": 1700000000,
  "exp": 1700000900,
  "jti": "unique-token-id"
}
```

### 2.3 Token Lifecycle

| Token | Lifetime | Storage | Refresh |
|-------|----------|---------|---------|
| Access Token | 15 minutes | Memory (browser) / SecureStorage (mobile) | Via refresh token |
| Refresh Token | 7 days | httpOnly secure cookie (web) / SecureStorage (mobile) | Rotates on use |
| MFA Session | 30 days | Server-side Redis | Re-verify MFA |

### 2.4 MFA Implementation

```
Setup Flow:
1. User enables MFA → server generates TOTP secret
2. Display QR code (otpauth:// URI)
3. User scans with authenticator app (Google Auth, Authy)
4. User enters 6-digit code → server verifies → MFA enabled

Login Flow with MFA:
1. POST /auth/login → validate credentials → response: { mfaRequired: true, mfaToken: "..." }
2. POST /auth/mfa/verify → { mfaToken, code } → response: { accessToken, refreshToken }
3. Subsequent logins from trusted device skip MFA for 30 days
```

## 3. Authorization (RBAC)

### 3.1 Role Hierarchy

```
Owner ──────────────────────────────────────────────────────────┐
    ├── Full access, billing, workspace management               │
    ├── Can manage admins                                        │
    │                                                             │
Admin ──────────────────────────────────────────────────────────┤
    ├── Module-level access (configurable per module)            │
    ├── Create/manage users                                      │
    │                                                             │
Manager ────────────────────────────────────────────────────────┤
    ├── Department/team-scoped access                            │
    ├── Approve documents within scope                           │
    │                                                             │
User ───────────────────────────────────────────────────────────┤
    ├── Self-service: own data, own documents                    │
    ├── Create transactions                                      │
    │                                                             │
Read Only ──────────────────────────────────────────────────────┘
    ├── View-only access to assigned modules
```

### 3.2 Permission Model

```
Permission Format: {module}.{entity}.{action}
Examples:
    sales.order.create
    sales.order.read
    sales.order.update
    sales.order.approve
    inventory.product.manage
    accounting.journal.lock
    hr.employee.*          (wildcard: all actions on employee)
    *.report.read          (wildcard module)
```

### 3.3 Row-Level Security

Every database query is scoped by `workspaceId`. The middleware enforces this at the ORM level:

```python
# BaseViewSet — all Read/Write operations inherit this
class WorkspaceScopedViewSet(ModelViewSet):
    def get_queryset(self):
        return self.queryset.filter(workspace_id=self.request.workspace_id)
    
    def perform_create(self, serializer):
        serializer.save(workspace_id=self.request.workspace_id)
```

## 4. Data Security

### 4.1 Encryption

| Layer | Method | Scope |
|-------|--------|-------|
| In Transit | TLS 1.3 | All network traffic |
| At Rest | AES-256 | Database storage (disk encryption) |
| Field Level | AES-256-GCM | PII fields: phone, email, address, salary, PAN |
| File Storage | Server-side encryption (S3) | Uploaded documents |

### 4.2 Sensitive Field Encryption

```python
# Auto-encrypted fields using MongoEngine field type
class Employee(Document):
    name = StringField()           # Plain text
    phone = EncryptedStringField() # AES-256-GCM
    email = EncryptedStringField()
    salary = EncryptedDecimalField()
    pan_number = EncryptedStringField()
```

### 4.3 PII Masking

```
Role-based masking:
    Owner/Admin:    Full view
    Manager:        Masked phone (+***-***-1234), partial email (r***@mail.com)
    User:           Masked phone, masked email, no salary view
    Read Only:      All PII masked
```

## 5. API Security

### 5.1 Rate Limiting

| Limit | Scope | Window | Action |
|-------|-------|--------|--------|
| 1000 req/min | Per user | Sliding 60s | 429 Too Many Requests |
| 5000 req/min | Per API key | Sliding 60s | 429 Too Many Requests |
| 10 req/min | Login endpoint | Sliding 60s | After 5 failures → lockout |
| 60 req/min | Password reset | Sliding 60s | 429 Too Many Requests |

### 5.2 SQL Injection Prevention

- Parameterized queries via MongoDB safe types (no raw string concatenation)
- ORM/ODM usage (MongoEngine, Django ORM) for all data access
- Input sanitization on all user-supplied strings
- Aggregation pipeline uses `$match` with typed parameters

### 5.3 CORS Configuration

```python
CORS_ALLOWED_ORIGINS = [
    "https://app.rhinokhata.com",
    "https://*.rhinokhata.com",  # Wildcard for workspace subdomains
]
CORS_ALLOW_CREDENTIALS = True
CORS_EXPOSE_HEADERS = ["X-Request-Id", "X-RateLimit-Remaining"]
```

### 5.4 Security Headers

```
Content-Security-Policy: default-src 'self'; script-src 'self' cdn.rhinokhata.com
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), geolocation=(self)
```

## 6. Infrastructure Security

### 6.1 Network Segmentation

```
Internet
    │
    ▼
Cloudflare (DDoS protection, WAF)
    │
    ▼
Public Subnet:
    ├── Load Balancer (TLS termination)
    └── API Gateway (Traefik)
    │
    ▼
Private Subnet:
    ├── Application Services (K8s pods)
    ├── Message Queue (RabbitMQ)
    └── Cache (Redis)
    │
    ▼
Data Subnet:
    ├── MongoDB (no public access)
    ├── PostgreSQL (no public access)
    └── Elasticsearch (no public access)
```

### 6.2 Secrets Management

- **Vault** (HashiCorp) for all secrets: DB passwords, API keys, JWT private keys
- Secrets never in environment variables at rest; injected at pod startup
- Vault rotation policy: DB credentials rotated every 90 days
- Audit log of all secret access

## 7. Audit & Compliance

All security-relevant events are logged:

| Event | Logged Data | Retention |
|-------|-------------|-----------|
| Login success | user, IP, device, timestamp | 3 years |
| Login failure | user/IP, reason, timestamp | 3 years |
| Permission change | who, target user, old/new role | 5 years |
| MFA change | who, action (enable/disable/reset) | 5 years |
| API key created | who, key name, scopes | 5 years |
| Sensitive data access | who, resource, reason | 3 years |
| Password change | user, timestamp | 3 years |
| Account lockout | user/IP, timestamp | 3 years |

## 8. Incident Response

```
Tier 1: Automated (rate limit breach, brute force detection)
    → Auto-block IP/user for N minutes
    → Send alert to security team

Tier 2: Manual (suspicious activity pattern)
    → Security analyst reviews within 4 hours
    → Possible account suspension

Tier 3: Critical (data breach, system compromise)
    → Immediate service isolation
    → Incident response team activated
    → Customer notification within 24 hours (legal obligation)
```

---

*End of Chapter 07: Security Architecture*
