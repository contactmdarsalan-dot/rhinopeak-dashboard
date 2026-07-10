import type {
  AccountGroup,
  AccountLedgerResponse,
  AccountingValidationResponse,
  BalanceSheetResponse,
  ProfitLossResponse,
  TrialBalanceResponse,
  AppLanguage,
  AuditLog,
  BillScan,
  BillingRecord,
  Business,
  CashBankAccount,
  ControlAccountValidationResponse,
  Customer,
  CreditLedgerEntry,
  DocumentAttachment,
  Expense,
  FeatureFlag,
  GRN,
  GDN,
  WorkOrder,
  GeneratedReport,
  InventoryMovement,
  InventoryProduct,
  JournalEntry,
  MoneyMovement,
  Party,
  PartyLedgerEntry,
  PlatformOrganization,
  PlanType,
  PermissionKey,
  ParsedBillScan,
  Purchase,
  ReminderLog,
  ReminderTemplate,
  Sale,
  Supplier,
  SyncOperation,
  SupportTicket,
  TeamMember,
  WorkspaceRole,
} from '@/lib/domain';

export interface BackendSettings {
  businessName: string;
  panVatNumber: string;
  currency: string;
  language: AppLanguage;
  timezone: string;
  fiscalYearStart: string;
  dateFormat: string;
  numberFormat: string;
  taxRate: number;
  invoicePrefix: string;
  defaultInvoiceTemplateId?: string;
  defaultPriceLevelId?: string;
  receiptFooter: string;
  defaultPaymentMethod: string;
  compactTables: boolean;
  lowStockAlerts: boolean;
  dailySalesSummary: boolean;
  newCustomerSignup: boolean;
  twoFactorEnabled: boolean;
  scheduledReports: boolean;
  dashboardWidgets?: Array<{ component: string; title: string; size: string }>;
}

export interface BackendBootstrap {
  plan: PlanType;
  billingCycle: 'monthly' | 'annual';
  trialEndsAt: string;
  activeBusinessId: string;
  businesses: Business[];
  teamMembers: TeamMember[];
  roleDefinitions: WorkspaceRole[];
  sales: Sale[];
  parties?: Party[];
  partyLedger?: PartyLedgerEntry[];
  purchases?: Purchase[];
  expenses?: Expense[];
  expenseCategories?: string[];
  cashBankAccounts?: CashBankAccount[];
  moneyMovements?: MoneyMovement[];
  journalEntries?: JournalEntry[];
  documents?: DocumentAttachment[];
  billScans?: BillScan[];
  reminderTemplates?: ReminderTemplate[];
  reminderLogs?: ReminderLog[];
  syncOperations?: SyncOperation[];
  customers: Customer[];
  suppliers?: Supplier[];
  creditLedger?: CreditLedgerEntry[];
  inventory: InventoryProduct[];
  inventoryCategories?: string[];
  inventoryMovements: InventoryMovement[];
  grns?: GRN[];
  gdns?: GDN[];
  workOrders?: WorkOrder[];
  reports: GeneratedReport[];
  auditLogs: AuditLog[];
  billingHistory: BillingRecord[];
  platformOrganizations: PlatformOrganization[];
  featureFlags: FeatureFlag[];
  supportTickets: SupportTicket[];
  settings: BackendSettings;
  industries?: IndustryDTO[];
  pluginDefinitions?: PluginDefinitionDTO[];
  installedPlugins?: InstalledPluginDTO[];
  industryModules?: string[];
  industryCategories?: string[];
}

export interface IndustryDTO {
  slug: string;
  name: string;
  description: string;
  iconName: string;
  activeModules: string[];
  defaultInventoryCategories: string[];
  features: string[];
  isActive: boolean;
  order: number;
}

export interface PluginDefinitionDTO {
  slug: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  pricing: string;
  compatibleIndustries: string[];
  features: string[];
  requiresPlan: string;
  popular: boolean;
}

export interface InstalledPluginDTO {
  workspaceId: string;
  pluginSlug: string;
  status: 'enabled' | 'disabled';
  installedAt: string;
  enabledAt?: string;
  config?: Record<string, unknown>;
}

export interface EntityDetail {
  entity: string;
  kind: string;
  id: string;
  record: Record<string, unknown>;
  related: Record<string, Record<string, unknown>[]>;
}

export interface AssistantCommandResult {
  id: string;
  transcript: string;
  normalizedTranscript: string;
  language: 'en' | 'ne' | string;
  intent: string;
  confidence: number;
  requiresConfirmation: boolean;
  canExecute: boolean;
  route: string;
  slots: Record<string, unknown>;
  warnings: string[];
  missingSlots?: string[];
  nextSlot?: string;
  reply: string;
  safety: {
    autoExecute: boolean;
    reason: string;
  };
  executionStatus: 'Draft' | 'Executed' | string;
  createdAt: string;
  executedAt?: string;
  result?: Record<string, unknown>;
}

export interface AuthResponse {
  user: Omit<TeamMember, 'status' | 'lastActive'>;
  session: {
    accessToken: string;
    refreshToken: string;
    expiresAt: string;
  };
  bootstrap: BackendBootstrap;
  mfaRequired?: boolean;
  preAuthToken?: string;
}

/**
 * API base URL resolution.
 *
 * Resolution order (best to worst):
 *   1. NEXT_PUBLIC_API_URL env var (baked at build time)
 *      - In Docker/Coolify production: should be "/api" (relative — works everywhere
 *        because the browser resolves it against the current origin)
 *      - For local dev: can be "http://localhost:8000/api"
 *   2. Runtime override for stale build-time URLs:
 *      - If the baked env var points to "localhost" but the browser is on a
 *        different host (e.g. deployed domain), we override it to "/api".
 *      - This catches the common Coolify/Docker mistake where NEXT_PUBLIC_API_URL
 *        was set to "http://localhost:8000/api" at build time, making the app
 *        unreachable from any other machine.
 *   3. Auto-detect from window.location:
 *      - If hostname is "localhost" or "127.0.0.1": use localhost:8000 (dev convenience)
 *      - Otherwise (any deployed host): use "/api" relative — works on home Wi-Fi,
 *        mobile data, café Wi-Fi, anywhere
 *   4. Final fallback: "/api" relative
 *
 * Why this matters: if NEXT_PUBLIC_API_URL was missing during build and we fell
 * back to "http://localhost:8000/api", the app worked on the developer's home
 * machine but broke for any external user — because their browser tried to reach
 * THEIR own machine's port 8000, not the server. Using a relative URL avoids that.
 */
function resolveApiBaseUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_API_URL;

  // Server-side render: just return relative — browser will resolve against origin
  if (typeof window === 'undefined') {
    return fromEnv?.trim() || '/api';
  }

  const host = window.location.hostname;
  const isLocalDev = host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0';

  // Runtime override: if env var was baked in at build time pointing to localhost
  // but we're running on a deployed host, the bundle is stale — use relative URL instead.
  if (fromEnv?.trim()) {
    const envUrl = fromEnv.trim();
    const envPointsToLocal = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)/.test(envUrl);
    if (envPointsToLocal && !isLocalDev) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn(
          `[api] NEXT_PUBLIC_API_URL="${envUrl}" is baked into the build but the ` +
          `browser is on "${host}". Overriding to "/api". Set NEXT_PUBLIC_API_URL ` +
          `to "/api" in your Docker build args to silence this warning.`,
        );
      }
      return '/api';
    }
    return envUrl;
  }

  if (isLocalDev) {
    return 'http://localhost:8000/api';
  }

  // Any deployed host (rhinokhata.cloud, IP, sslip.io, etc): use relative URL
  return '/api';
}

const API_BASE_URL = resolveApiBaseUrl();

export interface PlatformAdminUser {
  id: string;
  name: string;
  email: string;
  role: 'Platform Owner' | 'Super Admin' | 'Support Admin';
  status: 'Active' | 'Invited' | 'Suspended';
  lastActive: string;
  phone?: string;
  permissions?: string[];
  lastLoginAt?: string;
  createdBy: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PlatformSecuritySession {
  id: string;
  adminId: string;
  adminName: string;
  adminEmail: string;
  role: 'Platform Owner' | 'Super Admin' | 'Support Admin';
  status: 'Active' | 'Expired' | 'Revoked';
  createdAt: string;
  expiresAt: string;
  revokedAt?: string;
  userAgent?: string;
  ipAddress?: string;
}

export interface SubscriptionInquiry {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  interestedPlan: string;
  notes: string;
  status: 'New' | 'Contacted' | 'Follow-up' | 'Won' | 'Paid' | 'Active';
  paidAt: string | null;
  paidAmount: number | null;
  convertedOrgId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformBootstrap {
  admin: PlatformAdminUser;
  admins: PlatformAdminUser[];
  organizations: PlatformOrganization[];
  featureFlags: FeatureFlag[];
  supportTickets: SupportTicket[];
  inquiries: SubscriptionInquiry[];
  securitySessions: PlatformSecuritySession[];
  database: {
    status: 'online' | 'offline';
    name: string;
    counts: Record<string, number>;
    checkedAt: string;
  };
  metrics: {
    mrr: number;
    arr: number;
    tenants: number;
    activeTenants: number;
    trialTenants: number;
    riskTenants: number;
    expiredTenants: number;
    users: number;
    salesEntries: number;
    openTickets: number;
    enabledFlags: number;
    activeSessions: number;
    newInquiries: number;
  };
}

export interface PlatformSession {
  accessToken: string;
  expiresAt: string;
}

interface PlatformAuthResponse {
  session: PlatformSession;
  bootstrap: PlatformBootstrap;
}

export function apiUrl(path: string) {
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireObject(value: unknown, label: string): Record<string, unknown> {
  if (!isObject(value)) {
    throw new Error(`${label} response was not an object.`);
  }
  return value;
}

function requireStringField(value: Record<string, unknown>, field: string, label: string) {
  if (typeof value[field] !== 'string' || value[field].length === 0) {
    throw new Error(`${label} response is missing ${field}.`);
  }
}

function requireArrayField(value: Record<string, unknown>, field: string, label: string) {
  if (!Array.isArray(value[field])) {
    throw new Error(`${label} response is missing ${field}.`);
  }
}

function validateBootstrap(value: unknown): BackendBootstrap {
  const bootstrap = requireObject(value, 'Bootstrap');
  for (const field of [
    'businesses',
    'teamMembers',
    'roleDefinitions',
    'sales',
    'customers',
    'inventory',
    'inventoryMovements',
    'reports',
    'auditLogs',
    'billingHistory',
    'platformOrganizations',
    'featureFlags',
    'supportTickets',
  ]) {
    requireArrayField(bootstrap, field, 'Bootstrap');
  }
  requireObject(bootstrap.settings, 'Settings');
  requireStringField(bootstrap, 'plan', 'Bootstrap');
  requireStringField(bootstrap, 'billingCycle', 'Bootstrap');
  return bootstrap as unknown as BackendBootstrap;
}

function validateAuthResponse(value: unknown): AuthResponse {
  const response = requireObject(value, 'Authentication');
  const user = requireObject(response.user, 'Authentication user');
  const session = requireObject(response.session, 'Authentication session');
  requireStringField(user, 'id', 'Authentication user');
  requireStringField(user, 'email', 'Authentication user');
  requireStringField(session, 'accessToken', 'Authentication session');
  requireStringField(session, 'refreshToken', 'Authentication session');
  requireStringField(session, 'expiresAt', 'Authentication session');
  return {
    ...(response as unknown as AuthResponse),
    bootstrap: validateBootstrap(response.bootstrap),
  };
}

// ── In-memory store token (avoids race condition with localStorage persist writes) ──
// The Zustand store sets these during initialization so that api.ts always reads
// the latest session token from memory rather than waiting for localStorage I/O.
let _storeGetState: (() => { session?: { accessToken?: string; refreshToken?: string } | null }) | null = null;
let _storeSetState: ((partial: { session?: { accessToken: string; refreshToken: string; expiresAt: string } | null }) => void) | null = null;

/**
 * Register the Zustand store's getState so api.ts can read the live session token.
 * Called once from store/index.ts to break the circular import.
 */
export function registerStoreGetState(
  getState: () => { session?: { accessToken?: string; refreshToken?: string } | null },
): void {
  _storeGetState = getState;
}

/**
 * Register the Zustand store's setState so api.ts can update the session
 * after a successful token refresh.
 */
export function registerStoreSetState(
  setState: (partial: { session?: { accessToken: string; refreshToken: string; expiresAt: string } | null }) => void,
): void {
  _storeSetState = setState;
}

// ── User token refresh ──
// Promise-based lock so concurrent 401 requests all wait for one refresh and retry.
let _refreshPromise: Promise<boolean> | null = null;

async function _tryRefreshToken(): Promise<boolean> {
  if (_refreshPromise) return _refreshPromise;

  _refreshPromise = _doRefresh();

  try {
    return await _refreshPromise;
  } finally {
    _refreshPromise = null;
  }
}

async function _doRefresh(): Promise<boolean> {
  try {
    const state = _storeGetState?.();
    const refreshToken = state?.session?.refreshToken;
    if (!refreshToken) {
      console.warn('[api] _doRefresh: no refreshToken available' + (state ? '' : ' (_storeGetState not registered)'));
      return false;
    }

    const res = await fetch(apiUrl('/auth/refresh'), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.warn(`[api] _doRefresh: refresh endpoint returned ${res.status}`, payload);
      return false;
    }

    const authResponse = validateAuthResponse(payload);
    _storeSetState?.({ session: authResponse.session });

    return true;
  } catch (err) {
    console.warn('[api] _doRefresh: unexpected error', err);
    return false;
  }
}

// ── Platform token refresh ──
// Platform sessions have NO refreshToken, so a 401 means the session expired.
// On 401 we clear the stored session and signal the platform portal component
// to return to the login form. The promise lock prevents redundant clears.
export const PLATFORM_STORAGE_KEY = 'rhinokhata-platform-session-v1';

let _platformRefreshPromise: Promise<boolean> | null = null;
let _platformSessionClear: (() => void) | null = null;

/**
 * Register a callback that the platform portal component calls to clear its
 * in-memory session state when the token expires.
 */
export function registerPlatformSessionClear(clear: () => void): void {
  _platformSessionClear = clear;
}

async function _tryRefreshPlatformToken(): Promise<boolean> {
  if (_platformRefreshPromise) return _platformRefreshPromise;

  _platformRefreshPromise = _doPlatformRefresh();

  try {
    return await _platformRefreshPromise;
  } finally {
    _platformRefreshPromise = null;
  }
}

async function _doPlatformRefresh(): Promise<boolean> {
  try {
    // Platform sessions can't be refreshed — clear the stale token so the
    // portal component returns to the login form on next re-render.
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(PLATFORM_STORAGE_KEY);
    }
    _platformSessionClear?.();
    return false; // Signal that the caller should NOT retry; show the login form
  } catch {
    return false;
  }
}

const REQUEST_TIMEOUT = 30_000;
const BLOB_REQUEST_TIMEOUT = 60_000;

function fetchWithTimeout(url: string, options: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const signal = options.signal ? anySignal(options.signal, controller.signal) : controller.signal;
  return fetch(url, { ...options, signal }).finally(() => clearTimeout(timeoutId));
}

function anySignal(...signals: AbortSignal[]): AbortSignal {
  const controller = new AbortController();
  for (const sig of signals) {
    if (sig.aborted) {
      controller.abort(sig.reason);
      return controller.signal;
    }
    sig.addEventListener('abort', () => controller.abort(sig.reason), { once: true });
  }
  return controller.signal;
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  headers.set('X-Requested-With', 'XMLHttpRequest');

  // Attach access token from store if available (covers cases where cookies
  // are blocked or SameSite restricts cross-origin cookie delivery)
  const token = _storeGetState?.()?.session?.accessToken;
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetchWithTimeout(apiUrl(path), {
    ...options,
    cache: 'no-store',
    credentials: 'include',
    headers,
  }, REQUEST_TIMEOUT);
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    // Token expired — attempt a token refresh and retry the original request.
    // Concurrent 401s all await the same in-flight refresh via the promise lock.
    if (response.status === 401) {
      const refreshed = await _tryRefreshToken();
      if (refreshed) {
        // Retry once with the new access token
        return request(path, options);
      }
    }
    throw new Error(payload.error ?? `API request failed with status ${response.status}`);
  }

  return payload as T;
}

async function publicRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  headers.set('X-Requested-With', 'XMLHttpRequest');

  const response = await fetchWithTimeout(apiUrl(path), {
    ...options,
    cache: 'no-store',
    credentials: 'include',
    headers,
  }, REQUEST_TIMEOUT);
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.error ?? `API request failed with status ${response.status}`);
  }

  return payload as T;
}

async function platformRequest<T>(path: string, accessToken?: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const response = await fetchWithTimeout(apiUrl(path), {
    ...options,
    cache: 'no-store',
    credentials: 'include',
    headers,
  }, REQUEST_TIMEOUT);
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    // Platform session expired — clear the stored session so the portal
    // component returns to the login form automatically.
    if (response.status === 401) {
      await _tryRefreshPlatformToken();
      // Don't retry — the token cannot be refreshed.
      // The platform portal component will show the login form.
    }
    throw new Error(payload.error ?? `API request failed with status ${response.status}`);
  }

  return payload as T;
}
/**
 * Make an API request and return the response as a Blob.
 * Uses the same promise-locked token refresh as request().
 * On 401, refreshes the token and retries once.
 * Throws on non-OK responses with the error message from the backend.
 */
export async function requestBlob<T = Blob>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  headers.set("X-Requested-With", "XMLHttpRequest");

  const token = _storeGetState?.()?.session?.accessToken;
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response = await fetchWithTimeout(apiUrl(path), {
    ...options,
    cache: "no-store",
    credentials: "include",
    headers,
  }, BLOB_REQUEST_TIMEOUT);

  // Token expired — refresh and retry once (same pattern as request())
  if (response.status === 401) {
    const refreshed = await _tryRefreshToken();
    if (refreshed) {
      const newToken = _storeGetState?.()?.session?.accessToken;
      if (newToken) {
        headers.set("Authorization", `Bearer ${newToken}`);
      }
      response = await fetchWithTimeout(apiUrl(path), {
        ...options,
        cache: "no-store",
        credentials: "include",
        headers,
      }, BLOB_REQUEST_TIMEOUT);
    }
  }

  if (!response.ok) {
    let errorMsg = `API request failed with status ${response.status}`;
    try {
      const errorData = await response.clone().json().catch(() => ({}));
      if (errorData?.error) errorMsg = errorData.error;
    } catch { /* ignore parse errors */ }
    throw new Error(errorMsg);
  }

  return response.blob() as Promise<T>;
}



/**
 * Attempt to refresh the user's session token.
 * Returns true if the refresh succeeded and the store was updated.
 */
export async function refreshAccessToken(): Promise<boolean> {
  return _tryRefreshToken();
}

export async function getBackendHealth() {
  return request<{ ok: boolean; database: string; counts: Record<string, number> }>('/health');
}

export async function getBootstrap(accessToken?: string) {
  const response = await request<{ bootstrap: BackendBootstrap }>('/bootstrap', {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
  });
  return validateBootstrap(response.bootstrap);
}

export async function fetchAvailablePlugins(industry?: string): Promise<PluginDefinitionDTO[]> {
  const params = industry ? `?industry=${encodeURIComponent(industry)}` : '';
  const response = await request<{ plugins: PluginDefinitionDTO[] }>(`/plugin/available${params}`);
  return response.plugins ?? [];
}

export async function fetchInstalledPlugins(): Promise<InstalledPluginDTO[]> {
  const response = await request<{ plugins: InstalledPluginDTO[] }>('/plugin/installed');
  return response.plugins ?? [];
}

export async function fetchIndustries(): Promise<IndustryDTO[]> {
  const response = await request<{ industries: IndustryDTO[]; total: number }>('/industries');
  return response.industries ?? [];
}

export async function fetchIndustryDetail(slug: string): Promise<IndustryDTO | null> {
  try {
    const response = await request<{ industry: IndustryDTO }>(`/industries/${encodeURIComponent(slug)}`);
    return response.industry ?? null;
  } catch {
    return null;
  }
}

export async function fetchIndustryPlugins(slug: string): Promise<PluginDefinitionDTO[]> {
  const response = await request<{ plugins: PluginDefinitionDTO[] }>(`/industries/${encodeURIComponent(slug)}/plugins`);
  return response.plugins ?? [];
}

export async function fetchMarketplaceList(industry?: string): Promise<PluginDefinitionDTO[]> {
  const params = industry ? `?industry=${encodeURIComponent(industry)}` : '';
  const response = await request<{ plugins: PluginDefinitionDTO[] }>(`/marketplace/list${params}`);
  return response.plugins ?? [];
}

export async function fetchMarketplaceSearch(opts: {
  q?: string; category?: string; industry?: string; license?: string;
}): Promise<PluginDefinitionDTO[]> {
  const params = new URLSearchParams();
  if (opts.q) params.set('q', opts.q);
  if (opts.category) params.set('category', opts.category);
  if (opts.industry) params.set('industry', opts.industry);
  if (opts.license) params.set('license', opts.license);
  const qs = params.toString();
  const response = await request<{ plugins: PluginDefinitionDTO[] }>(`/marketplace/search${qs ? `?${qs}` : ''}`);
  return response.plugins ?? [];
}

export async function fetchIndustryFeaturesMatrix(): Promise<Record<string, { coreFeatures: string[]; premiumFeatures: string[] }>> {
  const response = await request<{ matrix: Record<string, { coreFeatures: string[]; premiumFeatures: string[] }> }>('/industries/features/all');
  return response.matrix ?? {};
}

// ── Blueprint Engine API ──────────────────────────────────────────────────

export interface BlueprintSummary {
  slug: string;
  industry: string;
  description: string;
  icon: string;
  color: string;
  coreModuleCount: number;
  pluginCount: number;
  roleCount: number;
  features: string[];
}

export interface BlueprintDetail {
  slug: string;
  industry: string;
  icon: string;
  color: string;
  description: string;
  core_modules: string[];
  pages: string[];
  roles: Array<{ name: string; description: string; permissions: string[] }>;
  workflows: Array<{ key: string; name: string; description: string; steps: Array<{ name: string; action: string; fields: string[] }> }>;
  inventory_categories: string[];
  recommended_plugins: Array<{ slug: string; priority: number }>;
  default_dashboard: { widgets: Array<{ component: string; title: string; size: string }> };
  default_settings: Record<string, unknown>;
  reports: Array<{ key: string; name: string; type: string }>;
  features: string[];
}

export interface BlueprintInstallResult {
  blueprint: string;
  industry: string;
  created: { roles: number; inventoryCategories: number; coa: number; reports: number };
  errors: string[];
  installedAt: string;
}

export async function fetchBlueprints(): Promise<BlueprintSummary[]> {
  const response = await request<{ blueprints: BlueprintSummary[]; total: number }>('/blueprints');
  return response.blueprints ?? [];
}

export async function fetchBlueprintDetail(slug: string): Promise<BlueprintDetail | null> {
  try {
    const response = await request<{ blueprint: BlueprintDetail }>(`/blueprints/${encodeURIComponent(slug)}`);
    return response.blueprint ?? null;
  } catch {
    return null;
  }
}

export async function fetchBlueprintSummary(slug: string): Promise<Record<string, unknown> | null> {
  try {
    const response = await request<{ summary: Record<string, unknown> }>(`/blueprints/${encodeURIComponent(slug)}/summary`);
    return response.summary ?? null;
  } catch {
    return null;
  }
}

export async function fetchBlueprintPlugins(slug: string): Promise<Array<{ slug: string; priority: number }>> {
  const response = await request<{ plugins: Array<{ slug: string; priority: number }>; total: number }>(`/blueprints/${encodeURIComponent(slug)}/plugins`);
  return response.plugins ?? [];
}

export async function workspaceInstallBlueprint(blueprintSlug: string): Promise<BlueprintInstallResult> {
  const response = await request<{ success: boolean; result: BlueprintInstallResult }>('/workspace/install-blueprint', {
    method: 'POST',
    body: JSON.stringify({ blueprint_slug: blueprintSlug }),
  });
  return response.result;
}

export interface OnboardingInstallResult {
  taskId: string;
  status: string;
  progressUrl: string;
  sseUrl: string;
}

export async function startOnboardingInstall(payload: {
  blueprint_slug: string;
  org: Record<string, string>;
  business_size: string | null;
  goals: string[];
}): Promise<OnboardingInstallResult> {
  const response = await request<OnboardingInstallResult>('/onboarding/install', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response;
}

export async function workspaceInstallPlugin(pluginSlug: string): Promise<InstalledPluginDTO> {
  const response = await request<{ plugin: InstalledPluginDTO }>(`/plugin/workspace/install/${encodeURIComponent(pluginSlug)}`, { method: 'POST' });
  return response.plugin;
}

export async function workspaceEnablePlugin(pluginSlug: string): Promise<InstalledPluginDTO> {
  const response = await request<{ plugin: InstalledPluginDTO }>(`/plugin/workspace/enable/${encodeURIComponent(pluginSlug)}`, { method: 'POST' });
  return response.plugin;
}

export async function workspaceDisablePlugin(pluginSlug: string): Promise<InstalledPluginDTO> {
  const response = await request<{ plugin: InstalledPluginDTO }>(`/plugin/workspace/disable/${encodeURIComponent(pluginSlug)}`, { method: 'POST' });
  return response.plugin;
}

export async function workspaceRemovePlugin(pluginSlug: string): Promise<void> {
  await request<{ message: string }>(`/plugin/workspace/remove/${encodeURIComponent(pluginSlug)}`, { method: 'DELETE' });
}

export async function getSessionFromCookie() {
  const response = await request<unknown>('/auth/session');
  return validateAuthResponse(response);
}

export async function loginWithBackend(email: string, password: string) {
  const response = await request<unknown>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return validateAuthResponse(response);
}

export async function registerWithBackend(name: string, email: string, password: string, businessName: string) {
  const response = await request<unknown>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, businessName }),
  });
  return validateAuthResponse(response);
}

export async function loginWithGoogleInBackend(idToken: string, businessName?: string) {
  const response = await request<unknown>('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ idToken, businessName }),
  });
  return validateAuthResponse(response);
}

export async function refreshSession(refreshToken: string) {
  const response = await request<unknown>('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
  return validateAuthResponse(response);
}

export async function logoutFromBackend(refreshToken?: string) {
  return request<{ ok: boolean }>('/auth/logout', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
}

export async function requestPasswordReset(email: string) {
  return request<{ ok: boolean; message: string; resetToken?: string }>('/auth/password/request', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(email: string, token: string, password: string) {
  return request<{ ok: boolean; message: string }>('/auth/password/reset', {
    method: 'POST',
    body: JSON.stringify({ email, token, password }),
  });
}

export async function verifyEmailSend() {
  return request<{ ok: boolean; message: string }>('/auth/verify-email/send', {
    method: 'POST',
    body: '{}',
  });
}

export async function verifyEmailConfirm(token: string) {
  return request<{ ok: boolean; message: string }>('/auth/verify-email/confirm', {
    method: 'POST',
    body: JSON.stringify({ token }),
  });
}

export async function setupMfa(password: string) {
  return request<{ secret: string; otpauth_url: string; backup_codes: string[] }>('/auth/mfa/setup', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export async function verifyMfa(code: string, preAuthToken?: string) {
  return validateAuthResponse(await request<unknown>('/auth/mfa/verify', {
    method: 'POST',
    body: JSON.stringify({ code, preAuthToken }),
  }));
}

export async function disableMfa(password: string) {
  return request<{ ok: boolean; message: string }>('/auth/mfa/disable', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export async function changePassword(currentPassword: string, newPassword: string) {
  return request<{ ok: boolean; message: string }>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function listSessions() {
  return request<{ sessions: Array<{ id: string; userAgent: string; ipAddress: string; createdAt: string; lastActive: string; isCurrent: boolean }> }>('/auth/sessions');
}

export async function revokeSession(sessionId: string) {
  return request<{ ok: boolean }>(`/auth/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
}

export async function listApiKeys() {
  return request<{ apiKeys: Array<{ id: string; name: string; prefix: string; permissions: string[]; lastUsedAt: string; createdAt: string }> }>('/auth/api-keys');
}

export async function createApiKey(name: string, permissions?: string[]) {
  return request<{ id: string; name: string; prefix: string; key: string; createdAt: string }>('/auth/api-keys', {
    method: 'POST',
    body: JSON.stringify({ name, permissions }),
  });
}

export async function revokeApiKey(keyId: string) {
  return request<{ ok: boolean }>(`/auth/api-keys/${encodeURIComponent(keyId)}`, { method: 'DELETE' });
}

export async function getMobileBootstrap(accessToken?: string) {
  const response = await request<{ bootstrap: BackendBootstrap }>('/mobile/bootstrap', {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
  });
  return validateBootstrap(response.bootstrap);
}

export async function getEntityDetail(entity: string, id: string) {
  const response = await request<{ detail: EntityDetail }>(`/details/${encodeURIComponent(entity)}/${encodeURIComponent(id)}`);
  return response.detail;
}

export async function createSaleInBackend(sale: Sale) {
  return request<{ sale: Sale; bootstrap: BackendBootstrap }>('/sales', {
    method: 'POST',
    body: JSON.stringify(sale),
  });
}

export async function patchSaleInBackend(saleId: string, patch: Partial<Sale>) {
  return request<{ sale: Sale }>(`/sales/${saleId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteSaleInBackend(saleId: string) {
  return request<{ ok: boolean }>(`/sales/${saleId}`, { method: 'DELETE' });
}

export async function createCustomerInBackend(customer: Customer) {
  return request<{ customer: Customer }>('/customers', {
    method: 'POST',
    body: JSON.stringify(customer),
  });
}

export async function patchCustomerInBackend(customerId: string, patch: Partial<Customer>) {
  return request<{ customer: Customer }>(`/customers/${customerId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteCustomerInBackend(customerId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/customers/${customerId}`, { method: 'DELETE' });
}

export async function createSupplierInBackend(supplier: Supplier) {
  return request<{ supplier: Supplier; bootstrap: BackendBootstrap }>('/suppliers', {
    method: 'POST',
    body: JSON.stringify(supplier),
  });
}

export async function patchSupplierInBackend(supplierId: string, patch: Partial<Supplier>) {
  return request<{ supplier: Supplier; bootstrap: BackendBootstrap }>(`/suppliers/${supplierId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteSupplierInBackend(supplierId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/suppliers/${supplierId}`, { method: 'DELETE' });
}

export async function createCreditEntryInBackend(entry: CreditLedgerEntry) {
  return request<{ entry: CreditLedgerEntry; bootstrap: BackendBootstrap }>('/credit-ledger', {
    method: 'POST',
    body: JSON.stringify(entry),
  });
}

export async function patchCreditEntryInBackend(entryId: string, patch: Partial<CreditLedgerEntry>) {
  return request<{ record: CreditLedgerEntry; bootstrap: BackendBootstrap }>(`/credit-ledger/${entryId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteCreditEntryInBackend(entryId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/credit-ledger/${entryId}`, { method: 'DELETE' });
}

export async function createPartyInBackend(party: Party) {
  return request<{ party: Party; bootstrap: BackendBootstrap }>('/parties', {
    method: 'POST',
    body: JSON.stringify(party),
  });
}

export async function patchPartyInBackend(partyId: string, patch: Partial<Party>) {
  return request<{ party: Party; bootstrap: BackendBootstrap }>(`/parties/${partyId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deletePartyInBackend(partyId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/parties/${partyId}`, { method: 'DELETE' });
}

export async function createPartyLedgerEntryInBackend(entry: PartyLedgerEntry) {
  return request<{ entry: PartyLedgerEntry; bootstrap: BackendBootstrap }>('/party-ledger', {
    method: 'POST',
    body: JSON.stringify(entry),
  });
}

export async function createPurchaseInBackend(purchase: Purchase) {
  return request<{ purchase: Purchase; bootstrap: BackendBootstrap }>('/purchases', {
    method: 'POST',
    body: JSON.stringify(purchase),
  });
}

export async function patchPurchaseInBackend(purchaseId: string, patch: Partial<Purchase>) {
  return request<{ purchase: Purchase; bootstrap: BackendBootstrap }>(`/purchases/${purchaseId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deletePurchaseInBackend(purchaseId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/purchases/${purchaseId}`, { method: 'DELETE' });
}

export async function createExpenseInBackend(expense: Expense) {
  return request<{ expense: Expense; bootstrap: BackendBootstrap }>('/expenses', {
    method: 'POST',
    body: JSON.stringify(expense),
  });
}

export async function patchExpenseInBackend(expenseId: string, patch: Partial<Expense>) {
  return request<{ expense: Expense; bootstrap: BackendBootstrap }>(`/expenses/${expenseId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteExpenseInBackend(expenseId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/expenses/${expenseId}`, { method: 'DELETE' });
}

export async function createExpenseCategoryInBackend(name: string) {
  return request<{ categories: string[] }>('/expenses/categories', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export async function patchExpenseCategoryInBackend(oldName: string, newName: string) {
  return request<{ categories: string[]; bootstrap: BackendBootstrap }>(`/expenses/categories/${encodeURIComponent(oldName)}`, {
    method: 'PATCH',
    body: JSON.stringify({ name: newName }),
  });
}

export async function deleteExpenseCategoryInBackend(name: string) {
  return request<{ categories: string[] }>(`/expenses/categories/${encodeURIComponent(name)}`, { method: 'DELETE' });
}

export async function createCashBankAccountInBackend(account: CashBankAccount) {
  return request<{ account: CashBankAccount; bootstrap: BackendBootstrap }>('/cash-bank-accounts', {
    method: 'POST',
    body: JSON.stringify(account),
  });
}

export async function patchCashBankAccountInBackend(accountId: string, patch: Partial<CashBankAccount>) {
  return request<{ account: CashBankAccount; bootstrap: BackendBootstrap }>(`/cash-bank-accounts/${accountId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteCashBankAccountInBackend(accountId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/cash-bank-accounts/${accountId}`, { method: 'DELETE' });
}

export async function createMoneyMovementInBackend(movement: MoneyMovement) {
  return request<{ movement: MoneyMovement; bootstrap: BackendBootstrap }>('/money-movements', {
    method: 'POST',
    body: JSON.stringify(movement),
  });
}

export async function patchMoneyMovementInBackend(movementId: string, patch: Partial<MoneyMovement>) {
  return request<{ record: MoneyMovement; bootstrap: BackendBootstrap }>(`/money-movements/${movementId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteMoneyMovementInBackend(movementId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/money-movements/${movementId}`, { method: 'DELETE' });
}

export async function createDocumentInBackend(document: DocumentAttachment) {
  return request<{ document: DocumentAttachment; bootstrap: BackendBootstrap }>('/documents', {
    method: 'POST',
    body: JSON.stringify(document),
  });
}

export async function patchDocumentInBackend(documentId: string, patch: Partial<DocumentAttachment>) {
  return request<{ record: DocumentAttachment; bootstrap: BackendBootstrap }>(`/documents/${documentId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteDocumentInBackend(documentId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/documents/${documentId}`, { method: 'DELETE' });
}

export async function uploadBillScanInBackend(input: {
  rawText?: string;
  imageDataUrl?: string;
  fileName?: string;
  mimeType?: string;
  size?: number;
  sourceType?: 'camera' | 'upload' | 'manual';
}) {
  return request<{ billScan: BillScan; bootstrap: BackendBootstrap }>('/bill-scans/upload', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function parseBillScanInBackend(scanId: string, rawText?: string) {
  return request<{ billScan: BillScan; parsed: ParsedBillScan; bootstrap: BackendBootstrap }>(`/bill-scans/${scanId}/parse`, {
    method: 'POST',
    body: JSON.stringify({ rawText }),
  });
}

export async function approveBillScanInBackend(scanId: string, targetRecordType: 'Expense' | 'Purchase' | 'Sale', approved: ParsedBillScan) {
  return request<{ billScan: BillScan; target: Record<string, unknown>; document: DocumentAttachment; bootstrap: BackendBootstrap }>(`/bill-scans/${scanId}/approve`, {
    method: 'POST',
    body: JSON.stringify({ targetRecordType, approved }),
  });
}

export async function aiParseBillScanInBackend(scanId: string) {
  return request<{
    billScan: BillScan;
    parsed: ParsedBillScan;
    aiEnhancements: {
      vendorMatch?: ParsedBillScan['vendorMatch'];
      aiCategory?: string;
    };
    bootstrap: BackendBootstrap;
  }>(`/bill-scans/${scanId}/ai/parse`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function deleteBillScanInBackend(scanId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/bill-scans/${scanId}`, { method: 'DELETE' });
}

export async function runAssistantCommandInBackend(input: {
  transcript: string;
  language?: AppLanguage;
  confirm?: boolean;
  overrides?: Record<string, unknown>;
  draft?: AssistantCommandResult | Record<string, unknown>;
  conversation?: AssistantCommandResult | Record<string, unknown>;
  activeCommand?: AssistantCommandResult | Record<string, unknown>;
}) {
  return request<{ assistantCommand: AssistantCommandResult; bootstrap?: BackendBootstrap }>('/assistant/command', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function createReminderTemplateInBackend(template: ReminderTemplate) {
  return request<{ template: ReminderTemplate; bootstrap: BackendBootstrap }>('/reminder-templates', {
    method: 'POST',
    body: JSON.stringify(template),
  });
}

export async function patchReminderTemplateInBackend(templateId: string, patch: Partial<ReminderTemplate>) {
  return request<{ record: ReminderTemplate; bootstrap: BackendBootstrap }>(`/reminder-templates/${templateId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteReminderTemplateInBackend(templateId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/reminder-templates/${templateId}`, { method: 'DELETE' });
}

export async function createReminderLogInBackend(log: ReminderLog) {
  return request<{ log: ReminderLog; bootstrap: BackendBootstrap }>('/reminders', {
    method: 'POST',
    body: JSON.stringify(log),
  });
}

export async function patchReminderLogInBackend(logId: string, patch: Partial<ReminderLog>) {
  return request<{ record: ReminderLog; bootstrap: BackendBootstrap }>(`/reminders/${logId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteReminderLogInBackend(logId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/reminders/${logId}`, { method: 'DELETE' });
}

export async function pushSyncOperationInBackend(operation: SyncOperation) {
  return request<{ operation: SyncOperation; bootstrap: BackendBootstrap }>('/sync/push', {
    method: 'POST',
    body: JSON.stringify(operation),
  });
}

export async function patchSyncOperationInBackend(operationId: string, patch: Partial<SyncOperation>) {
  return request<{ record: SyncOperation; bootstrap: BackendBootstrap }>(`/sync-operations/${operationId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteSyncOperationInBackend(operationId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/sync-operations/${operationId}`, { method: 'DELETE' });
}

export async function createProductInBackend(product: InventoryProduct) {
  return request<{ product: InventoryProduct }>('/inventory', {
    method: 'POST',
    body: JSON.stringify(product),
  });
}

export async function patchProductInBackend(productId: string, patch: Partial<InventoryProduct>) {
  return request<{ record: InventoryProduct; bootstrap: BackendBootstrap }>(`/inventory/${productId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteProductInBackend(productId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/inventory/${productId}`, { method: 'DELETE' });
}

export async function createInventoryCategoryInBackend(name: string) {
  return request<{ categories: string[] }>('/inventory/categories', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export async function patchInventoryCategoryInBackend(oldName: string, name: string) {
  return request<{ categories: string[]; bootstrap: BackendBootstrap }>(`/inventory/categories/${encodeURIComponent(oldName)}`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  });
}

export async function deleteInventoryCategoryInBackend(name: string) {
  return request<{ categories: string[] }>(`/inventory/categories/${encodeURIComponent(name)}`, {
    method: 'DELETE',
  });
}

export async function createMovementInBackend(movement: InventoryMovement) {
  return request<{ movement: InventoryMovement; bootstrap: BackendBootstrap }>('/inventory/movements', {
    method: 'POST',
    body: JSON.stringify(movement),
  });
}

export async function patchMovementInBackend(movementId: string, patch: Partial<InventoryMovement>) {
  return request<{ record: InventoryMovement; bootstrap: BackendBootstrap }>(`/inventory-movements/${movementId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteMovementInBackend(movementId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/inventory-movements/${movementId}`, { method: 'DELETE' });
}

export async function createReportInBackend(report: GeneratedReport) {
  return request<{ report: GeneratedReport }>('/reports', {
    method: 'POST',
    body: JSON.stringify(report),
  });
}

export async function patchReportInBackend(reportId: string, patch: Partial<GeneratedReport>) {
  return request<{ record: GeneratedReport; bootstrap: BackendBootstrap }>(`/reports/${reportId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteReportInBackend(reportId: string) {
  return request<{ ok: boolean; bootstrap: BackendBootstrap }>(`/reports/${reportId}`, { method: 'DELETE' });
}

export async function patchSettingsInBackend(patch: Partial<BackendSettings>) {
  return request<{ settings: BackendSettings }>('/settings', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function updateBusinessProfileInBackend(data: {
  businessName: string;
  businessCategory: string;
  panVatNumber: string;
  phone: string;
  address: string;
  logo?: string;
}) {
  return request<{ settings: BackendSettings; businesses: Business[] }>('/auth/setup-profile', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function patchBillingPlanInBackend(input: {
  plan: PlanType;
  billingCycle: 'monthly' | 'annual';
  record?: BillingRecord;
}) {
  return request<{ bootstrap: BackendBootstrap }>('/billing/plan', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function initiatePaymentInBackend(input: {
  gateway: 'esewa' | 'khalti';
  amount: number;
  plan: 'pro';
  billingCycle: 'monthly' | 'annual';
}) {
  return request<{
    transactionUuid: string;
    payment: {
      gateway: 'esewa' | 'khalti';
      form_url?: string;
      fields?: Record<string, string>;
      payment_url?: string;
      pidx?: string;
      error?: string;
      note?: string;
    };
    session: Record<string, unknown>;
  }>('/payments/initiate', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function createRoleInBackend(role: WorkspaceRole) {
  return request<{ role: WorkspaceRole }>('/roles', {
    method: 'POST',
    body: JSON.stringify(role),
  });
}

export async function patchRoleInBackend(roleId: string, patch: Partial<WorkspaceRole>) {
  return request<{ role: WorkspaceRole }>(`/roles/${roleId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deleteRoleInBackend(roleId: string) {
  return request<{ ok: boolean; fallbackRole: string }>(`/roles/${roleId}`, { method: 'DELETE' });
}

export async function patchUserRoleInBackend(userId: string, roleName: string) {
  return request<{ user: TeamMember }>(`/users/${userId}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role: roleName }),
  });
}

export async function inviteUserInBackend(input: {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions?: PermissionKey[];
}) {
  return request<{ user: TeamMember }>('/users/invite', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function getInviteInBackend(token: string) {
  return publicRequest<{
    invite: {
      token: string;
      workspaceName: string;
      inviterName: string;
      role: string;
      email: string;
    };
  }>(`/invites/${encodeURIComponent(token)}`);
}

export async function acceptInviteInBackend(input: { token: string; password: string }) {
  return publicRequest<AuthResponse>('/invites/accept', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function getPlatformAuthState() {
  return platformRequest<{
    ownerExists: boolean;
    adminCount: number;
    setupRequired: boolean;
    setupTokenRequired: boolean;
  }>('/platform/auth/state');
}

export async function setupPlatformOwner(input: {
  name: string;
  email: string;
  password: string;
  setupToken?: string;
}) {
  return platformRequest<PlatformAuthResponse>('/platform/auth/setup-owner', undefined, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function loginPlatformAdmin(email: string, password: string) {
  return platformRequest<PlatformAuthResponse>('/platform/auth/login', undefined, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function getPlatformBootstrap(accessToken: string) {
  const response = await platformRequest<{ bootstrap: PlatformBootstrap }>('/platform/bootstrap', accessToken);
  return response.bootstrap;
}

export async function createPlatformAdmin(accessToken: string, input: {
  name: string;
  email: string;
  password: string;
  role: 'Super Admin' | 'Support Admin';
}) {
  return platformRequest<{ admin: PlatformAdminUser; bootstrap: PlatformBootstrap }>('/platform/admins', accessToken, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function patchPlatformAdmin(accessToken: string, adminId: string, patch: Partial<PlatformAdminUser> & { password?: string }) {
  return platformRequest<{ admin: PlatformAdminUser; bootstrap: PlatformBootstrap }>(`/platform/admins/${adminId}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deletePlatformAdmin(accessToken: string, adminId: string) {
  return platformRequest<{ ok: boolean; bootstrap: PlatformBootstrap }>(`/platform/admins/${adminId}`, accessToken, {
    method: 'DELETE',
    body: JSON.stringify({}),
  });
}

export async function createPlatformOrganization(accessToken: string, input: {
  businessName: string;
  ownerName: string;
  ownerEmail: string;
  password: string;
  plan: PlanType;
  status: PlatformOrganization['status'];
  category?: string;
  address?: string;
  country?: string;
  timezone?: string;
}) {
  return platformRequest<{ organization: PlatformOrganization; bootstrap: PlatformBootstrap }>('/platform/organizations', accessToken, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function patchPlatformOrganization(accessToken: string, orgId: string, patch: Partial<PlatformOrganization>) {
  return platformRequest<{ organization: PlatformOrganization; bootstrap: PlatformBootstrap }>(`/platform/organizations/${orgId}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deletePlatformOrganization(accessToken: string, orgId: string) {
  return platformRequest<{ ok: boolean; bootstrap: PlatformBootstrap }>(`/platform/organizations/${orgId}`, accessToken, {
    method: 'DELETE',
    body: JSON.stringify({}),
  });
}

export async function createPlatformFeatureFlag(accessToken: string, input: {
  name: string;
  description?: string;
  area: FeatureFlag['area'];
  enabled: boolean;
  rollout?: number;
  risk: FeatureFlag['risk'];
}) {
  return platformRequest<{ featureFlag: FeatureFlag; bootstrap: PlatformBootstrap }>('/platform/feature-flags', accessToken, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function patchPlatformFeatureFlag(accessToken: string, flagId: string, patch: Partial<FeatureFlag>) {
  return platformRequest<{ featureFlag: FeatureFlag; bootstrap: PlatformBootstrap }>(`/platform/feature-flags/${flagId}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deletePlatformFeatureFlag(accessToken: string, flagId: string) {
  return platformRequest<{ ok: boolean; bootstrap: PlatformBootstrap }>(`/platform/feature-flags/${flagId}`, accessToken, {
    method: 'DELETE',
    body: JSON.stringify({}),
  });
}

export async function createPlatformSupportTicket(accessToken: string, input: {
  orgId: string;
  subject: string;
  priority: SupportTicket['priority'];
  assignedTo?: string;
  channel?: SupportTicket['channel'];
}) {
  return platformRequest<{ supportTicket: SupportTicket; bootstrap: PlatformBootstrap }>('/platform/support-tickets', accessToken, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function patchPlatformSupportTicket(accessToken: string, ticketId: string, patch: Partial<SupportTicket>) {
  return platformRequest<{ supportTicket: SupportTicket; bootstrap: PlatformBootstrap }>(`/platform/support-tickets/${ticketId}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deletePlatformSupportTicket(accessToken: string, ticketId: string) {
  return platformRequest<{ ok: boolean; bootstrap: PlatformBootstrap }>(`/platform/support-tickets/${ticketId}`, accessToken, {
    method: 'DELETE',
    body: JSON.stringify({}),
  });
}

export async function fetchPlatformInquiries(accessToken: string) {
  return platformRequest<{ inquiries: SubscriptionInquiry[] }>('/platform/inquiries', accessToken);
}

export async function createPlatformInquiry(accessToken: string, input: {
  name: string; company?: string; email?: string; phone?: string;
  interestedPlan?: string; notes?: string;
}) {
  return platformRequest<{ inquiry: SubscriptionInquiry; bootstrap: PlatformBootstrap }>('/platform/inquiries', accessToken, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function patchPlatformInquiry(accessToken: string, inquiryId: string, patch: Partial<SubscriptionInquiry> & { paidAmount?: number }) {
  return platformRequest<{ inquiry: SubscriptionInquiry; bootstrap: PlatformBootstrap }>(`/platform/inquiries/${inquiryId}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deletePlatformInquiry(accessToken: string, inquiryId: string) {
  return platformRequest<{ ok: boolean; bootstrap: PlatformBootstrap }>(`/platform/inquiries/${inquiryId}`, accessToken, {
    method: 'DELETE',
    body: JSON.stringify({}),
  });
}

export async function revokePlatformSession(accessToken: string, sessionId: string) {
  return platformRequest<{ ok: boolean; bootstrap: PlatformBootstrap }>(`/platform/sessions/${sessionId}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify({ revoked: true }),
  });
}

export async function logoutPlatformAdmin(accessToken?: string) {
  return platformRequest<{ ok: boolean }>('/platform/auth/logout', accessToken, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

// ═══════════════════════════════════════════════════════════════════════
// Plans & Features API (public + platform)
// ═══════════════════════════════════════════════════════════════════════

export async function getPlans() {
  return publicRequest<{ plans: import('@/lib/domain').Plan[] }>('/plans');
}

export async function getPlanFeatures() {
  return publicRequest<{ features: import('@/lib/domain').PlanFeature[] }>('/plan-features');
}

export async function createPlatformPlan(accessToken: string, input: {
  name: string;
  slug: string;
  description: string;
  monthlyPrice: number;
  annualPrice: number;
  currency: string;
  featureIds: string[];
  highlighted: boolean;
  isActive: boolean;
  sortOrder: number;
  badgeText?: string;
  ctaText: string;
  ctaHref: string;
}) {
  return platformRequest<{ plan: import('@/lib/domain').Plan }>('/platform/plans', accessToken, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function patchPlatformPlan(accessToken: string, planId: string, patch: Partial<import('@/lib/domain').Plan>) {
  return platformRequest<{ plan: import('@/lib/domain').Plan }>(`/platform/plans/${planId}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deletePlatformPlan(accessToken: string, planId: string) {
  return platformRequest<{ ok: boolean }>(`/platform/plans/${planId}`, accessToken, {
    method: 'DELETE',
    body: JSON.stringify({}),
  });
}

export async function createPlatformPlanFeature(accessToken: string, input: {
  name: string;
  description: string;
  category: import('@/lib/domain').PlanFeature['category'];
}) {
  return platformRequest<{ feature: import('@/lib/domain').PlanFeature }>('/platform/plan-features', accessToken, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function patchPlatformPlanFeature(accessToken: string, featureId: string, patch: Partial<import('@/lib/domain').PlanFeature>) {
  return platformRequest<{ feature: import('@/lib/domain').PlanFeature }>(`/platform/plan-features/${featureId}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function deletePlatformPlanFeature(accessToken: string, featureId: string) {
  return platformRequest<{ ok: boolean }>(`/platform/plan-features/${featureId}`, accessToken, {
    method: 'DELETE',
    body: JSON.stringify({}),
  });
}

// ═══════════════════════════════════════════════════════════════════════
// Accounting API
// ═══════════════════════════════════════════════════════════════════════

export async function seedAccountsInBackend() {
  return request<{ accounts: Record<string, unknown>[] }>('/accounting/seed', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function listAccountsInBackend() {
  return request<{ accounts: Record<string, unknown>[] }>('/accounting/accounts');
}

export async function listAccountGroupsInBackend() {
  return request<{ groups: AccountGroup[] }>('/accounting/accounts/groups');
}

export async function createAccountInBackend(payload: { name: string; groupSlug: string; openingBalance?: number }) {
  return request<{ account: Record<string, unknown> }>('/accounting/accounts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAccountInBackend(accountId: string, payload: Record<string, unknown>) {
  return request<{ account: Record<string, unknown> }>(`/accounting/accounts/${accountId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteAccountInBackend(accountId: string) {
  return request<{ ok: boolean }>(`/accounting/accounts/${accountId}`, { method: 'DELETE' });
}

export async function createJournalEntryInBackend(payload: {
  date?: string;
  memo?: string;
  source?: string;
  lines: Array<{ accountId: string; debit?: number; credit?: number }>;
}) {
  return request<{ journalEntry: Record<string, unknown> }>('/accounting/journal-entries', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function listJournalEntriesInBackend(params?: {
  page?: number;
  pageSize?: number;
  fromDate?: string;
  toDate?: string;
  accountId?: string;
}) {
  const search = new URLSearchParams();
  if (params?.page) search.set('page', String(params.page));
  if (params?.pageSize) search.set('pageSize', String(params.pageSize));
  if (params?.fromDate) search.set('fromDate', params.fromDate);
  if (params?.toDate) search.set('toDate', params.toDate);
  if (params?.accountId) search.set('accountId', params.accountId);
  const qs = search.toString();
  return request<{ entries: Record<string, unknown>[]; pagination: Record<string, unknown> }>(
    `/accounting/journal-entries${qs ? `?${qs}` : ''}`
  );
}

export async function getJournalEntryInBackend(journalId: string) {
  return request<{ journalEntry: Record<string, unknown> }>(`/accounting/journal-entries/${journalId}`);
}

export async function deleteJournalEntryInBackend(journalId: string) {
  return request<{ ok: boolean }>(`/accounting/journal-entries/${journalId}`, { method: 'DELETE' });
}

export async function getTrialBalanceInBackend() {
  return request<TrialBalanceResponse>('/accounting/trial-balance');
}

export async function getProfitLossInBackend(fromDate?: string, toDate?: string) {
  const search = new URLSearchParams();
  if (fromDate) search.set('fromDate', fromDate);
  if (toDate) search.set('toDate', toDate);
  const qs = search.toString();
  return request<ProfitLossResponse>(`/accounting/profit-loss${qs ? `?${qs}` : ''}`);
}

export async function getBalanceSheetInBackend() {
  return request<BalanceSheetResponse>('/accounting/balance-sheet');
}

// ═══════════════════════════════════════════════════════════════════════
// Voucher API (8 Tally Prime 9 voucher types)
// ═══════════════════════════════════════════════════════════════════════

export async function listVoucherTypesInBackend() {
  return request<{ types: Array<{ slug: string; name: string; prefix: string; description: string }> }>('/accounting/voucher-types');
}

export async function createVoucherInBackend(payload: Record<string, unknown>) {
  return request<{ voucher: Record<string, unknown> }>('/accounting/vouchers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function listVouchersInBackend(params?: {
  page?: number;
  pageSize?: number;
  fromDate?: string;
  toDate?: string;
  voucherType?: string;
}) {
  const search = new URLSearchParams();
  if (params?.page) search.set('page', String(params.page));
  if (params?.pageSize) search.set('pageSize', String(params.pageSize));
  if (params?.fromDate) search.set('fromDate', params.fromDate);
  if (params?.toDate) search.set('toDate', params.toDate);
  if (params?.voucherType) search.set('voucherType', params.voucherType);
  const qs = search.toString();
  return request<{ entries: Record<string, unknown>[]; pagination: Record<string, unknown> }>(
    `/accounting/vouchers${qs ? `?${qs}` : ''}`
  );
}

export async function getVoucherInBackend(voucherId: string) {
  return request<{ voucher: Record<string, unknown> }>(`/accounting/vouchers/${voucherId}`);
}

export async function deleteVoucherInBackend(voucherId: string) {
  return request<{ ok: boolean }>(`/accounting/vouchers/${voucherId}`, { method: 'DELETE' });
}

export async function closePeriodInBackend(periodEndDate?: string) {
  return request<{ journalEntry: Record<string, unknown> }>('/accounting/close-period', {
    method: 'POST',
    body: JSON.stringify({ periodEndDate }),
  });
}

export async function validateAccountingEquationInBackend() {
  return request<AccountingValidationResponse>('/accounting/validate');
}

export async function getAccountLedgerInBackend(accountId: string, params?: { fromDate?: string; toDate?: string; page?: number; pageSize?: number }) {
  const search = new URLSearchParams();
  if (params?.fromDate) search.set('fromDate', params.fromDate);
  if (params?.toDate) search.set('toDate', params.toDate);
  if (params?.page) search.set('page', String(params.page));
  if (params?.pageSize) search.set('pageSize', String(params.pageSize));
  const qs = search.toString();
  return request<AccountLedgerResponse>(`/accounting/accounts/${accountId}/ledger${qs ? `?${qs}` : ''}`);
}

// ═══════════════════════════════════════════════════════════════════════
// Tally Prime - Advanced Accounting API
// ═══════════════════════════════════════════════════════════════════════

export async function getCashFlowInBackend(fromDate?: string, toDate?: string) {
  const search = new URLSearchParams();
  if (fromDate) search.set('fromDate', fromDate);
  if (toDate) search.set('toDate', toDate);
  const qs = search.toString();
  return request<import('@/lib/domain').CashFlowResponse>(`/accounting/cash-flow${qs ? `?${qs}` : ''}`);
}

export async function getFundFlowInBackend(fromDate?: string, toDate?: string) {
  const search = new URLSearchParams();
  if (fromDate) search.set('fromDate', fromDate);
  if (toDate) search.set('toDate', toDate);
  const qs = search.toString();
  return request<import('@/lib/domain').FundFlowResponse>(`/accounting/fund-flow${qs ? `?${qs}` : ''}`);
}

export async function getRatioAnalysisInBackend() {
  return request<import('@/lib/domain').RatioAnalysisResponse>('/accounting/ratios');
}

export async function getAgeingAnalysisInBackend(type: 'Receivables' | 'Payables') {
  return request<import('@/lib/domain').AgeingAnalysisResponse>(`/accounting/ageing?type=${type}`);
}

export async function getComparativeBalanceSheetInBackend(previousPeriod?: string, currentPeriod?: string) {
  const search = new URLSearchParams();
  if (previousPeriod) search.set('previousPeriod', previousPeriod);
  if (currentPeriod) search.set('currentPeriod', currentPeriod);
  const qs = search.toString();
  return request<import('@/lib/domain').ComparativeBalanceSheetResponse>(`/accounting/comparative-balance-sheet${qs ? `?${qs}` : ''}`);
}

// Cost Centers
export async function listCostCentersInBackend() {
  return request<{ costCenters: import('@/lib/domain').CostCenter[] }>('/accounting/cost-centers');
}

export async function createCostCenterInBackend(payload: { name: string; description?: string; department?: string; budgetAmount?: number }) {
  return request<{ costCenter: import('@/lib/domain').CostCenter }>('/accounting/cost-centers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateCostCenterInBackend(ccId: string, payload: Record<string, unknown>) {
  return request<{ costCenter: import('@/lib/domain').CostCenter }>(`/accounting/cost-centers/${ccId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteCostCenterInBackend(ccId: string) {
  return request<{ ok: boolean }>(`/accounting/cost-centers/${ccId}`, { method: 'DELETE' });
}

export async function getCostCenterReportInBackend() {
  return request<{ report: import('@/lib/domain').CostCenterReport[] }>('/accounting/cost-centers/report');
}

// Budgets
export async function listBudgetsInBackend() {
  return request<{ budgets: import('@/lib/domain').Budget[] }>('/accounting/budgets');
}

export async function createBudgetInBackend(payload: { name: string; fiscalYear: string; category: string; budgetedAmount: number; notes?: string }) {
  return request<{ budget: import('@/lib/domain').Budget }>('/accounting/budgets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateBudgetInBackend(budgetId: string, payload: Record<string, unknown>) {
  return request<{ budget: import('@/lib/domain').Budget }>(`/accounting/budgets/${budgetId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteBudgetInBackend(budgetId: string) {
  return request<{ ok: boolean }>(`/accounting/budgets/${budgetId}`, { method: 'DELETE' });
}

export async function getBudgetVarianceInBackend() {
  return request<{ report: import('@/lib/domain').BudgetVarianceReport }>('/accounting/budgets/variance');
}

// ═══════════════════════════════════════════════════════════════════════
// Tally Prime - Inventory Management API
// ═══════════════════════════════════════════════════════════════════════

// Godowns
export async function listGodownsInBackend() {
  return request<{ godowns: import('@/lib/domain').Godown[] }>('/inventory/godowns');
}

export async function createGodownInBackend(payload: { name: string; address?: string; inCharge?: string }) {
  return request<{ godown: import('@/lib/domain').Godown }>('/inventory/godowns', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteGodownInBackend(godownId: string) {
  return request<{ ok: boolean }>(`/inventory/godowns/${godownId}`, { method: 'DELETE' });
}

// Stock Groups
export async function listStockGroupsInBackend() {
  return request<{ stockGroups: import('@/lib/domain').StockGroup[] }>('/inventory/stock-groups');
}

export async function createStockGroupInBackend(payload: { name: string; description?: string }) {
  return request<{ stockGroup: import('@/lib/domain').StockGroup }>('/inventory/stock-groups', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteStockGroupInBackend(sgId: string) {
  return request<{ ok: boolean }>(`/inventory/stock-groups/${sgId}`, { method: 'DELETE' });
}

// Batches
export async function listBatchesInBackend(productId?: string) {
  const qs = productId ? `?productId=${encodeURIComponent(productId)}` : '';
  return request<{ batches: import('@/lib/domain').Batch[] }>(`/inventory/batches${qs}`);
}

export async function createBatchInBackend(payload: { productId: string; batchNo?: string; manufacturingDate?: string; expiryDate?: string; quantity?: number; costPrice?: number; godownId?: string }) {
  return request<{ batch: import('@/lib/domain').Batch }>('/inventory/batches', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteBatchInBackend(batchId: string) {
  return request<{ ok: boolean }>(`/inventory/batches/${batchId}`, { method: 'DELETE' });
}

export async function getBatchExpiryReportInBackend(days?: number) {
  const qs = days ? `?days=${days}` : '';
  return request<import('@/lib/domain').BatchExpiryReport>(`/inventory/batches/expiring${qs}`);
}

// Stock Valuation
export async function getStockValuationInBackend(method?: 'fifo' | 'lifo' | 'wac') {
  const qs = method ? `?method=${method}` : '';
  return request<import('@/lib/domain').StockValuationResponse>(`/inventory/valuation${qs}`);
}

// Purchase Orders
export async function listPurchaseOrdersInBackend() {
  return request<{ purchaseOrders: import('@/lib/domain').PurchaseOrder[] }>('/inventory/purchase-orders');
}

export async function createPurchaseOrderInBackend(payload: Partial<import('@/lib/domain').PurchaseOrder>) {
  return request<{ purchaseOrder: import('@/lib/domain').PurchaseOrder }>('/inventory/purchase-orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updatePurchaseOrderInBackend(orderId: string, payload: Record<string, unknown>) {
  return request<{ purchaseOrder: import('@/lib/domain').PurchaseOrder }>(`/inventory/purchase-orders/${orderId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deletePurchaseOrderInBackend(orderId: string) {
  return request<{ ok: boolean }>(`/inventory/purchase-orders/${orderId}`, { method: 'DELETE' });
}

// Sales Orders
export async function listSalesOrdersInBackend() {
  return request<{ salesOrders: import('@/lib/domain').SalesOrder[] }>('/inventory/sales-orders');
}

export async function createSalesOrderInBackend(payload: Partial<import('@/lib/domain').SalesOrder>) {
  return request<{ salesOrder: import('@/lib/domain').SalesOrder }>('/inventory/sales-orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateSalesOrderInBackend(orderId: string, payload: Record<string, unknown>) {
  return request<{ salesOrder: import('@/lib/domain').SalesOrder }>(`/inventory/sales-orders/${orderId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteSalesOrderInBackend(orderId: string) {
  return request<{ ok: boolean }>(`/inventory/sales-orders/${orderId}`, { method: 'DELETE' });
}

// Stock Transfers
export async function listStockTransfersInBackend() {
  return request<{ transfers: import('@/lib/domain').StockTransfer[] }>('/inventory/stock-transfers');
}

export async function createStockTransferInBackend(payload: Partial<import('@/lib/domain').StockTransfer>) {
  return request<{ transfer: import('@/lib/domain').StockTransfer }>('/inventory/stock-transfers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteStockTransferInBackend(transferId: string) {
  return request<{ ok: boolean }>(`/inventory/stock-transfers/${transferId}`, { method: 'DELETE' });
}

// Reorder Analysis
export async function getReorderAnalysisInBackend() {
  return request<import('@/lib/domain').ReorderAnalysisResponse>('/inventory/reorder');
}

// ═══════════════════════════════════════════════════════════════════════
// Immutable Ledger — Reversal & Correction
// ═══════════════════════════════════════════════════════════════════════

export async function reverseJournalEntryInBackend(journalId: string, date?: string) {
  return request<{ reversalEntry: Record<string, unknown> }>(`/accounting/journal-entries/${journalId}/reverse`, {
    method: 'POST',
    body: JSON.stringify({ date }),
  });
}

export async function correctJournalEntryInBackend(journalId: string, lines: Array<{ accountId: string; debit?: number; credit?: number }>, memo?: string) {
  return request<{ reversal: Record<string, unknown>; correctedEntry: Record<string, unknown> }>(`/accounting/journal-entries/${journalId}/correct`, {
    method: 'POST',
    body: JSON.stringify({ lines, memo }),
  });
}

export async function getJournalAuditTrailInBackend(journalId: string) {
  return request<{ original: Record<string, unknown>; reversals: Record<string, unknown>[]; corrections: Record<string, unknown>[] }>(
    `/accounting/journal-entries/${journalId}/audit-trail`
  );
}

// ── Control Account Validation ───────────────────────────────────────

export async function validateControlAccountsInBackend() {
  return request<ControlAccountValidationResponse>('/accounting/control-accounts/validate');
}

// ── Fiscal Period Management ─────────────────────────────────────────

export async function listPeriodsInBackend(fiscalYear?: string) {
  const qs = fiscalYear ? `?fiscalYear=${fiscalYear}` : '';
  return request<{ periods: import('@/lib/domain').FiscalPeriod[] }>(`/accounting/periods${qs}`);
}

export async function lockPeriodInBackend(year: number, month: number) {
  return request<{ period: import('@/lib/domain').FiscalPeriod }>(`/accounting/periods/${year}/${month}/lock`, {
    method: 'POST', body: JSON.stringify({}),
  });
}

export async function unlockPeriodInBackend(year: number, month: number) {
  return request<{ period: import('@/lib/domain').FiscalPeriod }>(`/accounting/periods/${year}/${month}/unlock`, {
    method: 'POST', body: JSON.stringify({}),
  });
}

export async function closeFiscalPeriodInBackend(year: number, month: number) {
  return request<{ period: import('@/lib/domain').FiscalPeriod; closingEntry: Record<string, unknown> }>(
    `/accounting/periods/${year}/${month}/close`, { method: 'POST', body: JSON.stringify({}) }
  );
}

export async function validateDateInBackend(date: string) {
  return request<{ valid: boolean; period: import('@/lib/domain').FiscalPeriod }>('/accounting/validate-date', {
    method: 'POST', body: JSON.stringify({ date }),
  });
}

// ── Materialized Views / Reporting Engine ────────────────────────────

export async function listMaterializedViewsInBackend() {
  return request<{ views: Array<{ viewName: string; refreshedAt: string }> }>('/accounting/reporting/views');
}

export async function refreshMaterializedViewInBackend(viewName: string) {
  return request<{ viewName: string; data: Record<string, unknown>; refreshedAt: string }>(
    `/accounting/reporting/views/${viewName}/refresh`, { method: 'POST', body: JSON.stringify({}) }
  );
}

export async function getMaterializedViewInBackend(viewName: string) {
  return request<{ viewName: string; data: Record<string, unknown>; refreshedAt: string }>(
    `/accounting/reporting/views/${viewName}`
  );
}

export async function refreshAllViewsInBackend() {
  return request<{ refreshedAt: string; views: Record<string, unknown> }>('/accounting/reporting/refresh-all', {
    method: 'POST', body: JSON.stringify({}),
  });
}

export async function getFinancialSnapshotInBackend() {
  return request<{
    trialBalance: Record<string, unknown>;
    profitLoss: Record<string, unknown>;
    balanceSheet: Record<string, unknown>;
    cashFlow: Record<string, unknown>;
    ratios: Record<string, unknown>;
    snapshotAt: string;
  }>('/accounting/reporting/snapshot');
}

// ── Journal Generator Service ────────────────────────────────────────

export async function listJournalGeneratorsInBackend() {
  return request<{ generators: Record<string, string> }>('/accounting/generators');
}

export async function generateJournalFromSourceInBackend(sourceType: string, sourceId: string) {
  return request<{ journalEntry: Record<string, unknown> }>('/accounting/generate', {
    method: 'POST',
    body: JSON.stringify({ sourceType, sourceId }),
  });
}

// ── Multi-Dimension: Branches ────────────────────────────────────────

export async function listBranchesInBackend() {
  return request<{ branches: import('@/lib/domain').Branch[] }>('/accounting/branches');
}

export async function createBranchInBackend(payload: { code: string; name: string; address?: string; phone?: string; email?: string; manager?: string }) {
  return request<{ branch: import('@/lib/domain').Branch }>('/accounting/branches', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function getBranchInBackend(branchId: string) {
  return request<{ branch: import('@/lib/domain').Branch }>(`/accounting/branches/${branchId}`);
}

export async function updateBranchInBackend(branchId: string, payload: Partial<import('@/lib/domain').Branch>) {
  return request<{ branch: import('@/lib/domain').Branch }>(`/accounting/branches/${branchId}`, {
    method: 'PATCH', body: JSON.stringify(payload),
  });
}

export async function deleteBranchInBackend(branchId: string) {
  return request<{ ok: boolean }>(`/accounting/branches/${branchId}`, { method: 'DELETE' });
}

export async function postDimensionJournalInBackend(payload: {
  date?: string; memo?: string; branchId?: string; costCenterId?: string; segment?: string;
  lines: Array<{ accountId: string; debit?: number; credit?: number }>;
}) {
  return request<{ journalEntry: Record<string, unknown> }>('/accounting/dimension-journal', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function getDimensionTrialBalanceInBackend(dimension: string, dimensionId: string) {
  return request<{ rows: Record<string, unknown>[]; totalDebit: number; totalCredit: number }>(
    `/accounting/dimension/${dimension}/${dimensionId}/trial-balance`
  );
}

// ── Annex 5/6 Compliance ─────────────────────────────────────────────


// ═══════════════════════════════════════════════════════════════════════
// Tally Prime - Bank Reconciliation API
// ═══════════════════════════════════════════════════════════════════════

export async function listBankStatementsInBackend() {
  return request<{ statements: import('@/lib/domain').BankStatement[] }>('/bank-reconciliation/statements');
}

export async function importBankStatementInBackend(payload: {
  bankAccountId: string;
  bankAccountName: string;
  statementPeriod: string;
  openingBalance: number;
  closingBalance: number;
  entries: { date: string; description: string; amount: number; type: string; reference: string }[];
}) {
  return request<{ statement: import('@/lib/domain').BankStatement }>('/bank-reconciliation/statements', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getBankStatementInBackend(statementId: string) {
  return request<{ statement: import('@/lib/domain').BankStatement }>(`/bank-reconciliation/statements/${statementId}`);
}

export async function deleteBankStatementInBackend(statementId: string) {
  return request<{ ok: boolean }>(`/bank-reconciliation/statements/${statementId}`, { method: 'DELETE' });
}

export async function reconcileStatementInBackend(statementId: string) {
  return request<import('@/lib/domain').BankReconciliationResponse>(`/bank-reconciliation/statements/${statementId}/reconcile`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function manualMatchInBackend(statementId: string, statementEntryIdx: number, journalId: string) {
  return request<{ ok: boolean; message: string }>(`/bank-reconciliation/statements/${statementId}/match`, {
    method: 'POST',
    body: JSON.stringify({ statementEntryIdx, journalId }),
  });
}

export async function getReconciliationSummaryInBackend() {
  return request<import('@/lib/domain').ReconciliationSummary>('/bank-reconciliation/summary');
}

export async function parseBankStatementPDF(pdfBase64: string) {
  return request<{
    bankName: string;
    period: string;
    openingBalance: number;
    closingBalance: number;
    entries: { date: string; description: string; amount: number; type: string; reference: string }[];
    totalEntries: number;
    extractedText: string;
  }>('/bank-reconciliation/parse-pdf', {
    method: 'POST',
    body: JSON.stringify({ pdfBase64 }),
  });
}

// ═══════════════════════════════════════════════════════════════════════
// Manufacturing ERP API
// ═══════════════════════════════════════════════════════════════════════

export async function listWorkCentersInBackend() {
  return request<{ workCenters: import('@/lib/domain').WorkCenter[] }>('/manufacturing/work-centers');
}

export async function createWorkCenterInBackend(payload: Partial<import('@/lib/domain').WorkCenter>) {
  return request<{ workCenter: import('@/lib/domain').WorkCenter }>('/manufacturing/work-centers', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function updateWorkCenterInBackend(id: string, payload: Partial<import('@/lib/domain').WorkCenter>) {
  return request<{ workCenter: import('@/lib/domain').WorkCenter }>(`/manufacturing/work-centers/${id}`, {
    method: 'PATCH', body: JSON.stringify(payload),
  });
}

export async function deleteWorkCenterInBackend(id: string) {
  return request<{ ok: boolean }>(`/manufacturing/work-centers/${id}`, { method: 'DELETE' });
}

export async function listBOMsInBackend() {
  return request<{ boms: import('@/lib/domain').BOM[] }>('/manufacturing/boms');
}

export async function createBOMInBackend(payload: Partial<import('@/lib/domain').BOM>) {
  return request<{ bom: import('@/lib/domain').BOM }>('/manufacturing/boms', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function updateBOMInBackend(id: string, payload: Partial<import('@/lib/domain').BOM>) {
  return request<{ bom: import('@/lib/domain').BOM }>(`/manufacturing/boms/${id}`, {
    method: 'PATCH', body: JSON.stringify(payload),
  });
}

export async function deleteBOMInBackend(id: string) {
  return request<{ ok: boolean }>(`/manufacturing/boms/${id}`, { method: 'DELETE' });
}

export async function listRoutingsInBackend() {
  return request<{ routings: import('@/lib/domain').Routing[] }>('/manufacturing/routings');
}

export async function createRoutingInBackend(payload: Partial<import('@/lib/domain').Routing>) {
  return request<{ routing: import('@/lib/domain').Routing }>('/manufacturing/routings', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function updateRoutingInBackend(id: string, payload: Partial<import('@/lib/domain').Routing>) {
  return request<{ routing: import('@/lib/domain').Routing }>(`/manufacturing/routings/${id}`, {
    method: 'PATCH', body: JSON.stringify(payload),
  });
}

export async function deleteRoutingInBackend(id: string) {
  return request<{ ok: boolean }>(`/manufacturing/routings/${id}`, { method: 'DELETE' });
}

export async function listWorkOrdersInBackend() {
  return request<{ workOrders: import('@/lib/domain').WorkOrder[] }>('/manufacturing/work-orders');
}

export async function createWorkOrderInBackend(payload: Partial<import('@/lib/domain').WorkOrder>) {
  return request<{ workOrder: import('@/lib/domain').WorkOrder }>('/manufacturing/work-orders', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function updateWorkOrderInBackend(id: string, payload: Partial<import('@/lib/domain').WorkOrder>) {
  return request<{ workOrder: import('@/lib/domain').WorkOrder }>(`/manufacturing/work-orders/${id}`, {
    method: 'PATCH', body: JSON.stringify(payload),
  });
}

export async function deleteWorkOrderInBackend(id: string) {
  return request<{ ok: boolean }>(`/manufacturing/work-orders/${id}`, { method: 'DELETE' });
}

export async function listBatchRecordsInBackend() {
  return request<{ batchRecords: import('@/lib/domain').BatchRecord[] }>('/manufacturing/batch-records');
}

export async function createBatchRecordInBackend(payload: Partial<import('@/lib/domain').BatchRecord>) {
  return request<{ batchRecord: import('@/lib/domain').BatchRecord }>('/manufacturing/batch-records', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function updateBatchRecordInBackend(id: string, payload: Partial<import('@/lib/domain').BatchRecord>) {
  return request<{ batchRecord: import('@/lib/domain').BatchRecord }>(`/manufacturing/batch-records/${id}`, {
    method: 'PATCH', body: JSON.stringify(payload),
  });
}

export async function deleteBatchRecordInBackend(id: string) {
  return request<{ ok: boolean }>(`/manufacturing/batch-records/${id}`, { method: 'DELETE' });
}
export async function listCostCardsInBackend() {
  return request<{ standardCostCards: import('@/lib/domain').StandardCostCard[] }>('/manufacturing/standard-cost-cards');
}

export async function createCostCardInBackend(payload: Partial<import('@/lib/domain').StandardCostCard>) {
  return request<{ standardCostCard: import('@/lib/domain').StandardCostCard }>('/manufacturing/standard-cost-cards', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateCostCardInBackend(id: string, payload: Partial<import('@/lib/domain').StandardCostCard>) {
  return request<{ standardCostCard: import('@/lib/domain').StandardCostCard }>(`/manufacturing/standard-cost-cards/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteCostCardInBackend(id: string) {
  return request<{ ok: boolean }>(`/manufacturing/standard-cost-cards/${id}`, { method: 'DELETE' });
}

// Special manufacturing endpoints

export async function getWhereUsedInBackend(componentId: string) {
  return request<{ whereUsed: import('@/lib/domain').BOM[] }>(`/manufacturing/where-used/${componentId}`);
}

export async function getCostRollupInBackend(bomId: string) {
  return request<{ rollup: Record<string, unknown> }>(`/manufacturing/boms/${bomId}/cost-rollup`);
}

export async function getBatchGenealogyInBackend(batchId: string) {
  return request<{ genealogy: Record<string, unknown> }>(`/manufacturing/batch-records/${batchId}/genealogy`);
}
export async function listGRNsInBackend() {
  return request<{ grns: import('@/lib/domain').GRN[] }>('/manufacturing/grns');
}

export async function createGRNInBackend(payload: Partial<import('@/lib/domain').GRN>) {
  return request<{ grn: import('@/lib/domain').GRN }>('/manufacturing/grns', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function updateGRNInBackend(id: string, payload: Partial<import('@/lib/domain').GRN>) {
  return request<{ grn: import('@/lib/domain').GRN }>(`/manufacturing/grns/${id}`, {
    method: 'PATCH', body: JSON.stringify(payload),
  });
}

export async function deleteGRNInBackend(id: string) {
  return request<{ ok: boolean }>(`/manufacturing/grns/${id}`, { method: 'DELETE' });
}

export async function listGDNsInBackend() {
  return request<{ gdns: import('@/lib/domain').GDN[] }>('/manufacturing/gdns');
}

export async function createGDNInBackend(payload: Partial<import('@/lib/domain').GDN>) {
  return request<{ gdn: import('@/lib/domain').GDN }>('/manufacturing/gdns', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function updateGDNInBackend(id: string, payload: Partial<import('@/lib/domain').GDN>) {
  return request<{ gdn: import('@/lib/domain').GDN }>(`/manufacturing/gdns/${id}`, {
    method: 'PATCH', body: JSON.stringify(payload),
  });
}

export async function deleteGDNInBackend(id: string) {
  return request<{ ok: boolean }>(`/manufacturing/gdns/${id}`, { method: 'DELETE' });
}

// ═══════════════════════════════════════════════════════════════════════
// Manufacturing OEE / KPI API
// ═══════════════════════════════════════════════════════════════════════

export async function listOEEMetricsInBackend(params?: { workCenterId?: string; dateFrom?: string; dateTo?: string; page?: number; pageSize?: number }) {
  const search = new URLSearchParams();
  if (params?.workCenterId) search.set('workCenterId', params.workCenterId);
  if (params?.dateFrom) search.set('dateFrom', params.dateFrom);
  if (params?.dateTo) search.set('dateTo', params.dateTo);
  if (params?.page) search.set('page', String(params.page));
  if (params?.pageSize) search.set('pageSize', String(params.pageSize));
  const qs = search.toString();
  return request<{ oeeMetrics: import('@/lib/domain').OEEMetric[] }>(`/manufacturing/oee${qs ? `?${qs}` : ''}`);
}

export async function recordOEEMetricsInBackend(payload: Partial<import('@/lib/domain').OEEMetric>) {
  return request<{ oeeMetric: import('@/lib/domain').OEEMetric }>('/manufacturing/oee', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getOEESummaryInBackend(dateFrom?: string, dateTo?: string) {
  const search = new URLSearchParams();
  if (dateFrom) search.set('dateFrom', dateFrom);
  if (dateTo) search.set('dateTo', dateTo);
  const qs = search.toString();
  return request<import('@/lib/domain').OEESummary>(`/manufacturing/oee/summary${qs ? `?${qs}` : ''}`);
}

export async function listDowntimeEntriesInBackend(params?: { workCenterId?: string; dateFrom?: string; dateTo?: string; page?: number; pageSize?: number }) {
  const search = new URLSearchParams();
  if (params?.workCenterId) search.set('workCenterId', params.workCenterId);
  if (params?.dateFrom) search.set('dateFrom', params.dateFrom);
  if (params?.dateTo) search.set('dateTo', params.dateTo);
  if (params?.page) search.set('page', String(params.page));
  if (params?.pageSize) search.set('pageSize', String(params.pageSize));
  const qs = search.toString();
  return request<{ downtimeEntries: import('@/lib/domain').DowntimeEntry[] }>(`/manufacturing/downtime${qs ? `?${qs}` : ''}`);
}

export async function recordDowntimeEntryInBackend(payload: Partial<import('@/lib/domain').DowntimeEntry>) {
  return request<{ downtimeEntry: import('@/lib/domain').DowntimeEntry }>('/manufacturing/downtime', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// ═══════════════════════════════════════════════════════════════════════
// Manufacturing Audit Log API
// ═══════════════════════════════════════════════════════════════════════

export async function listManufacturingAuditLogsInBackend(params?: { targetKind?: string; targetId?: string; page?: number; pageSize?: number }) {
  const search = new URLSearchParams();
  if (params?.targetKind) search.set('targetKind', params.targetKind);
  if (params?.targetId) search.set('targetId', params.targetId);
  if (params?.page) search.set('page', String(params.page));
  if (params?.pageSize) search.set('pageSize', String(params.pageSize));
  const qs = search.toString();
  return request<{ auditLogs: import('@/lib/domain').AuditLog[] }>(`/manufacturing/audit${qs ? `?${qs}` : ''}`);
}

// ═══════════════════════════════════════════════════════════════════════
// Manufacturing Approval Workflow API
// ═══════════════════════════════════════════════════════════════════════

export async function getApprovalConfigInBackend(docType: string) {
  return request<{ config: import('@/lib/domain').ApprovalConfig }>(`/manufacturing/approval/config/${docType}`);
}

export async function setApprovalConfigInBackend(payload: Record<string, unknown>) {
  return request<{ config: import('@/lib/domain').ApprovalConfig }>('/manufacturing/approval/config', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function submitForApprovalInBackend(documentType: string, documentId: string) {
  return request<{ approval: import('@/lib/domain').ApprovalRecord }>('/manufacturing/approval/submit', {
    method: 'POST',
    body: JSON.stringify({ documentType, documentId }),
  });
}

export async function approveDocumentInBackend(approvalId: string, comments?: string) {
  return request<{ approval: import('@/lib/domain').ApprovalRecord }>(`/manufacturing/approval/${approvalId}/approve`, {
    method: 'POST',
    body: JSON.stringify({ comments: comments ?? '' }),
  });
}

export async function rejectDocumentInBackend(approvalId: string, reason?: string) {
  return request<{ approval: import('@/lib/domain').ApprovalRecord }>(`/manufacturing/approval/${approvalId}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason: reason ?? '' }),
  });
}

export async function getApprovalStatusInBackend(docType: string, docId: string) {
  return request<{ status: import('@/lib/domain').ApprovalStatus }>(`/manufacturing/approval/status/${docType}/${docId}`);
}

export async function listPendingApprovalsInBackend(role?: string, page?: number, pageSize?: number) {
  const search = new URLSearchParams();
  if (role) search.set('role', role);
  if (page) search.set('page', String(page));
  if (pageSize) search.set('pageSize', String(pageSize));
  const qs = search.toString();
  return request<{ pendingApprovals: import('@/lib/domain').PendingApproval[] }>(`/manufacturing/approval/pending${qs ? `?${qs}` : ''}`);
}

export async function listApprovalHistoryInBackend(documentType?: string, page?: number, pageSize?: number) {
  const search = new URLSearchParams();
  if (documentType) search.set('documentType', documentType);
  if (page) search.set('page', String(page));
  if (pageSize) search.set('pageSize', String(pageSize));
  const qs = search.toString();
  return request<{ history: import('@/lib/domain').ApprovalHistory[] }>(`/manufacturing/approval/history${qs ? `?${qs}` : ''}`);
}

// ═══════════════════════════════════════════════════════════════════════
// IRD Compliance API
// ═══════════════════════════════════════════════════════════════════════

export async function getIRDComplianceStatusInBackend() {
  return request<import('@/lib/domain').IRDComplianceStatus>('/manufacturing/ird/compliance-status');
}

export async function generateIRDSalesReportInBackend(fiscalYear: string, fromDate?: string, toDate?: string) {
  const search = new URLSearchParams();
  search.set('fiscalYear', fiscalYear);
  if (fromDate) search.set('fromDate', fromDate);
  if (toDate) search.set('toDate', toDate);
  return request<import('@/lib/domain').IRDSalesReport>(`/manufacturing/ird/sales-report?${search.toString()}`);
}

export async function generateIRDPurchaseReportInBackend(fiscalYear: string, fromDate?: string, toDate?: string) {
  const search = new URLSearchParams();
  search.set('fiscalYear', fiscalYear);
  if (fromDate) search.set('fromDate', fromDate);
  if (toDate) search.set('toDate', toDate);
  return request<import('@/lib/domain').IRDPurchaseReport>(`/manufacturing/ird/purchase-report?${search.toString()}`);
}

export async function getVATReturnSummaryInBackend(fiscalYear: string, period: string) {
  const search = new URLSearchParams();
  search.set('fiscalYear', fiscalYear);
  search.set('period', period);
  return request<import('@/lib/domain').VATReturnSummary>(`/manufacturing/ird/vat-return?${search.toString()}`);
}

export async function generateTDSCertificateInBackend(fiscalYear: string, panNumber: string) {
  const search = new URLSearchParams();
  search.set('fiscalYear', fiscalYear);
  search.set('panNumber', panNumber);
  return request<import('@/lib/domain').TDSCertificate>(`/manufacturing/ird/tds-certificate?${search.toString()}`);
}

// ═══════════════════════════════════════════════════════════════════════
// Costing Engine API
// ═══════════════════════════════════════════════════════════════════════

export async function getMarginalCostInBackend(productId: string) {
  return request<{ marginalCost: import('@/lib/domain').MarginalCostResult }>(`/manufacturing/costing/marginal/${productId}`);
}

export async function getAbsorptionCostInBackend(productId: string, overheadRate?: number) {
  const qs = overheadRate ? `?overheadRate=${overheadRate}` : '';
  return request<{ absorptionCost: import('@/lib/domain').AbsorptionCostResult }>(`/manufacturing/costing/absorption/${productId}${qs}`);
}

export async function getVarianceAnalysisInBackend(productId: string, period?: string) {
  const qs = period ? `?period=${period}` : '';
  return request<{ variance: import('@/lib/domain').VarianceAnalysisResult }>(`/manufacturing/costing/variance/${productId}${qs}`);
}

export async function listVarianceAnalysesInBackend(period?: string) {
  const qs = period ? `?period=${period}` : '';
  return request<{ analyses: import('@/lib/domain').VarianceAnalysisResult[] }>(`/manufacturing/costing/variances${qs}`);
}

export async function getBreakEvenInBackend(productId: string, periodFixedCosts?: number) {
  const search = new URLSearchParams();
  if (periodFixedCosts) search.set('periodFixedCosts', String(periodFixedCosts));
  const qs = search.toString();
  return request<{ breakEven: import('@/lib/domain').MarginalCostResult }>(`/manufacturing/costing/break-even/${productId}${qs ? `?${qs}` : ''}`);
}

export async function getScrapCostInBackend(productId: string, period?: string) {
  const qs = period ? `?period=${period}` : '';
  return request<{ scrap: import('@/lib/domain').ScrapCostResult }>(`/manufacturing/costing/scrap/${productId}${qs}`);
}

export async function listScrapAnalysesInBackend(period?: string) {
  const qs = period ? `?period=${period}` : '';
  return request<{ scrapAnalyses: import('@/lib/domain').ScrapCostResult[] }>(`/manufacturing/costing/scrap-analyses${qs}`);
}

export async function allocateByproductCostInBackend(payload: { productId: string; byproductValue: number }) {
  return request<{ byproduct: import('@/lib/domain').ByproductCostResult }>('/manufacturing/costing/byproduct', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// ═══════════════════════════════════════════════════════════════════════
// MRP Engine API
// ═══════════════════════════════════════════════════════════════════════

export async function calculateMRPInBackend(productId: string, demandQty?: number, horizonWeeks?: number) {
  const search = new URLSearchParams();
  if (demandQty) search.set('demandQty', String(demandQty));
  if (horizonWeeks) search.set('horizonWeeks', String(horizonWeeks));
  const qs = search.toString();
  return request<{ mrp: import('@/lib/domain').MRPResult }>(`/manufacturing/mrp/calculate/${productId}${qs ? `?${qs}` : ''}`);
}

export async function getCapacityPlanningInBackend(periodStart?: string, periodEnd?: string) {
  const search = new URLSearchParams();
  if (periodStart) search.set('periodStart', periodStart);
  if (periodEnd) search.set('periodEnd', periodEnd);
  const qs = search.toString();
  return request<{ capacity: import('@/lib/domain').CapacityResult }>(`/manufacturing/mrp/capacity${qs ? `?${qs}` : ''}`);
}

export async function getPurchaseRequisitionsInBackend(productId?: string) {
  const qs = productId ? `?productId=${productId}` : '';
  return request<{ requisitions: import('@/lib/domain').RequisitionResult }>(`/manufacturing/mrp/requisitions${qs}`);
}

// ═══════════════════════════════════════════════════════════════════════
// QMS API
// ═══════════════════════════════════════════════════════════════════════

export async function getQMSDashboardInBackend() {
  return request<{ dashboard: import('@/lib/domain').QMSDashboard }>('/manufacturing/qms/dashboard');
}

export async function listNCRsInBackend(status?: string, page?: number, pageSize?: number) {
  const search = new URLSearchParams();
  if (status) search.set('status', status);
  if (page) search.set('page', String(page));
  if (pageSize) search.set('pageSize', String(pageSize));
  const qs = search.toString();
  return request<{ ncrs: import('@/lib/domain').NCR[] }>(`/manufacturing/qms/ncrs${qs ? `?${qs}` : ''}`);
}

export async function createNCRInBackend(payload: Partial<import('@/lib/domain').NCR>) {
  return request<{ ncr: import('@/lib/domain').NCR }>('/manufacturing/qms/ncrs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateNCRInBackend(ncrId: string, payload: Partial<import('@/lib/domain').NCR>) {
  return request<{ ncr: import('@/lib/domain').NCR }>(`/manufacturing/qms/ncrs/${ncrId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteNCRInBackend(ncrId: string) {
  return request<{ ok: boolean }>(`/manufacturing/qms/ncrs/${ncrId}`, { method: 'DELETE' });
}

export async function listCAPAsInBackend(status?: string, page?: number, pageSize?: number) {
  const search = new URLSearchParams();
  if (status) search.set('status', status);
  if (page) search.set('page', String(page));
  if (pageSize) search.set('pageSize', String(pageSize));
  const qs = search.toString();
  return request<{ capas: import('@/lib/domain').CAPA[] }>(`/manufacturing/qms/capas${qs ? `?${qs}` : ''}`);
}

export async function createCAPAInBackend(payload: Partial<import('@/lib/domain').CAPA>) {
  return request<{ capa: import('@/lib/domain').CAPA }>('/manufacturing/qms/capas', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateCAPAInBackend(capaId: string, payload: Partial<import('@/lib/domain').CAPA>) {
  return request<{ capa: import('@/lib/domain').CAPA }>(`/manufacturing/qms/capas/${capaId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteCAPAInBackend(capaId: string) {
  return request<{ ok: boolean }>(`/manufacturing/qms/capas/${capaId}`, { method: 'DELETE' });
}

export async function listInspectionPlansInBackend(page?: number, pageSize?: number) {
  const search = new URLSearchParams();
  if (page) search.set('page', String(page));
  if (pageSize) search.set('pageSize', String(pageSize));
  const qs = search.toString();
  return request<{ inspection_plans: import('@/lib/domain').InspectionPlan[] }>(`/manufacturing/qms/inspection-plans${qs ? `?${qs}` : ''}`);
}

export async function createInspectionPlanInBackend(payload: Partial<import('@/lib/domain').InspectionPlan>) {
  return request<{ inspection_plan: import('@/lib/domain').InspectionPlan }>('/manufacturing/qms/inspection-plans', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// ═══════════════════════════════════════════════════════════════════════
// AI Product Identification API
// ═══════════════════════════════════════════════════════════════════════

export interface ProductIdentificationResult {
  name: string;
  description: string;
  category: string;
  confidence: number;
}

export async function identifyProductImageInBackend(imageDataUrl: string) {
  return request<{ result: ProductIdentificationResult }>('/ai/identify-product', {
    method: 'POST',
    body: JSON.stringify({ image: imageDataUrl }),
  });
}

// ═══════════════════════════════════════════════════════════════════════
// Tally Prime - Tax Compliance API
// ═══════════════════════════════════════════════════════════════════════

export async function getVATSummaryInBackend(fromDate?: string, toDate?: string) {
  const search = new URLSearchParams();
  if (fromDate) search.set('fromDate', fromDate);
  if (toDate) search.set('toDate', toDate);
  const qs = search.toString();
  return request<import('@/lib/domain').VATSummary>(`/tax/vat-summary${qs ? `?${qs}` : ''}`);
}

export async function getVATFilingReportInBackend(period: string, fromDate: string, toDate: string) {
  const search = new URLSearchParams();
  search.set('period', period);
  search.set('fromDate', fromDate);
  search.set('toDate', toDate);
  return request<import('@/lib/domain').VATFilingReport>(`/tax/vat-filing-report?${search.toString()}`);
}

// TDS
export async function listTDSEntriesInBackend(status?: string) {
  const qs = status ? `?status=${status}` : '';
  return request<{ tdsEntries: import('@/lib/domain').TDSRecord[] }>(`/tax/tds${qs}`);
}

export async function createTDSEntryInBackend(payload: Partial<import('@/lib/domain').TDSRecord>) {
  return request<{ tdsEntry: import('@/lib/domain').TDSRecord }>('/tax/tds', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateTDSEntryInBackend(tdsId: string, payload: Record<string, unknown>) {
  return request<{ tdsEntry: import('@/lib/domain').TDSRecord }>(`/tax/tds/${tdsId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteTDSEntryInBackend(tdsId: string) {
  return request<{ ok: boolean }>(`/tax/tds/${tdsId}`, { method: 'DELETE' });
}

export async function getTDSSummaryInBackend(fromDate?: string, toDate?: string) {
  const search = new URLSearchParams();
  if (fromDate) search.set('fromDate', fromDate);
  if (toDate) search.set('toDate', toDate);
  const qs = search.toString();
  return request<import('@/lib/domain').TDSSummary>(`/tax/tds-summary${qs ? `?${qs}` : ''}`);
}

export async function getTaxLiabilityInBackend() {
  return request<import('@/lib/domain').TaxLiabilityResponse>('/tax/liability');
}

// ── IRD Nepal Annex 5/6 Compliance ──────────────────────────────────

export async function getAnnex5InBackend(fiscalYear: string, month: number) {
  const qs = new URLSearchParams({ fiscal_year: fiscalYear, month: String(month) });
  return request<import('@/lib/domain').Annex5Response>(`/compliance/ird/annex-5?${qs}`);
}

export async function getAnnex6InBackend(fiscalYear: string) {
  const qs = new URLSearchParams({ fiscal_year: fiscalYear });
  return request<import('@/lib/domain').Annex6Response>(`/compliance/ird/annex-6?${qs}`);
}

// ═══════════════════════════════════════════════════════════════════════
// ISO/GMP Compliance API
// ═══════════════════════════════════════════════════════════════════════

export async function getComplianceDashboardInBackend() {
  return request<{ dashboard: import('@/lib/domain').ComplianceDashboard }>('/manufacturing/compliance/dashboard');
}

export async function listDocumentsInBackend(docType?: string, status?: string, page?: number, pageSize?: number) {
  const search = new URLSearchParams();
  if (docType) search.set('docType', docType);
  if (status) search.set('status', status);
  if (page) search.set('page', String(page));
  if (pageSize) search.set('pageSize', String(pageSize));
  const qs = search.toString();
  return request<{ documents: import('@/lib/domain').ComplianceDocument[] }>(`/manufacturing/compliance/documents${qs ? `?${qs}` : ''}`);
}

export async function createComplianceDocumentInBackend(payload: Partial<import('@/lib/domain').ComplianceDocument>) {
  return request<{ document: import('@/lib/domain').ComplianceDocument }>('/manufacturing/compliance/documents', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function updateDocumentInBackend(docId: string, payload: Partial<import('@/lib/domain').ComplianceDocument>) {
  return request<{ document: import('@/lib/domain').ComplianceDocument }>(`/manufacturing/compliance/documents/${docId}`, {
    method: 'PATCH', body: JSON.stringify(payload),
  });
}

export async function deleteComplianceDocumentInBackend(docId: string) {
  return request<{ ok: boolean }>(`/manufacturing/compliance/documents/${docId}`, { method: 'DELETE' });
}

export async function listESignaturesInBackend(documentId?: string) {
  const qs = documentId ? `?documentId=${documentId}` : '';
  return request<{ esignatures: import('@/lib/domain').ESignature[] }>(`/manufacturing/compliance/esignatures${qs}`);
}

export async function createESignatureInBackend(payload: Partial<import('@/lib/domain').ESignature>) {
  return request<{ esignature: import('@/lib/domain').ESignature }>('/manufacturing/compliance/esignatures', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function listChecklistsInBackend(area?: string) {
  const qs = area ? `?area=${area}` : '';
  return request<{ checklists: import('@/lib/domain').ComplianceChecklist[] }>(`/manufacturing/compliance/checklists${qs}`);
}

export async function createChecklistInBackend(payload: Partial<import('@/lib/domain').ComplianceChecklist>) {
  return request<{ checklist: import('@/lib/domain').ComplianceChecklist }>('/manufacturing/compliance/checklists', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function getChecklistInBackend(checklistId: string) {
  return request<{ checklist: import('@/lib/domain').ComplianceChecklist }>(`/manufacturing/compliance/checklists/${checklistId}`);
}

export async function submitAuditResultInBackend(payload: Partial<import('@/lib/domain').AuditResult>) {
  return request<{ auditResult: import('@/lib/domain').AuditResult }>('/manufacturing/compliance/audit-results', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function listAuditResultsInBackend(area?: string) {
  const qs = area ? `?area=${area}` : '';
  return request<{ auditResults: import('@/lib/domain').AuditResult[] }>(`/manufacturing/compliance/audit-results${qs}`);
}

// ═══════════════════════════════════════════════════════════════════════
// IoT & Machine Integration API
// ═══════════════════════════════════════════════════════════════════════

export async function getIotDashboardInBackend() {
  return request<{ dashboard: import('@/lib/domain').IotDashboard }>('/manufacturing/iot/dashboard');
}

export async function listMachinesInBackend(workCenterId?: string) {
  const qs = workCenterId ? `?workCenterId=${workCenterId}` : '';
  return request<{ machines: import('@/lib/domain').IoTMachine[] }>(`/manufacturing/iot/machines${qs}`);
}

export async function registerMachineInBackend(payload: Partial<import('@/lib/domain').IoTMachine>) {
  return request<{ machine: import('@/lib/domain').IoTMachine }>('/manufacturing/iot/machines', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function updateMachineInBackend(machineId: string, payload: Partial<import('@/lib/domain').IoTMachine>) {
  return request<{ machine: import('@/lib/domain').IoTMachine }>(`/manufacturing/iot/machines/${machineId}`, {
    method: 'PATCH', body: JSON.stringify(payload),
  });
}

export async function deleteMachineInBackend(machineId: string) {
  return request<{ ok: boolean }>(`/manufacturing/iot/machines/${machineId}`, { method: 'DELETE' });
}

export async function getMachineReadingsInBackend(machineId: string, sensorId?: string, limit?: number) {
  const search = new URLSearchParams();
  if (sensorId) search.set('sensorId', sensorId);
  if (limit) search.set('limit', String(limit));
  const qs = search.toString();
  return request<{ readings: import('@/lib/domain').SensorReading[] }>(`/manufacturing/iot/machines/${machineId}/readings${qs ? `?${qs}` : ''}`);
}

export async function mrpExplodeInBackend(productId: string, demandQty: number = 0) {
  return request<{ mrpExplosion: import('@/lib/domain').MrpExplosion }>(
    `/manufacturing/mrp/explode/${productId}?demandQty=${demandQty}`
  );
}

export async function streamSensorEventsInBackend(machineId: string, afterId?: string) {
  const qs = afterId ? `?afterId=${afterId}` : '';
  return request<{ stream: { events: import('@/lib/domain').SensorReading[]; count: number; lastId: string } }>(
    `/manufacturing/iot/stream/${machineId}${qs}`
  );
}

export async function getProductionCountersInBackend(machineId?: string) {
  const qs = machineId ? `?machineId=${machineId}` : '';
  return request<{ counters: import('@/lib/domain').ProductionCounter[] }>(`/manufacturing/iot/counters${qs}`);
}

export async function recordProductionCounterInBackend(payload: Partial<import('@/lib/domain').ProductionCounter>) {
  return request<{ counter: import('@/lib/domain').ProductionCounter }>('/manufacturing/iot/counters', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 2: WMS API — Warehouses / Zones / Aisles / Bins
// ═══════════════════════════════════════════════════════════════════════

export async function listWarehousesInBackend(page = 1, pageSize = 50) {
  return request<{ warehouses: import('@/lib/domain').Warehouse[] }>(`/wms/warehouses?page=${page}&pageSize=${pageSize}`);
}

export async function createWarehouseInBackend(payload: Partial<import('@/lib/domain').Warehouse>) {
  return request<{ warehouse: import('@/lib/domain').Warehouse }>('/wms/warehouses', { method: 'POST', body: JSON.stringify(payload) });
}

export async function getWarehouseInBackend(whId: string) {
  return request<{ warehouse: import('@/lib/domain').Warehouse }>(`/wms/warehouses/${whId}`);
}

export async function updateWarehouseInBackend(whId: string, payload: Partial<import('@/lib/domain').Warehouse>) {
  return request<{ warehouse: import('@/lib/domain').Warehouse }>(`/wms/warehouses/${whId}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function deleteWarehouseInBackend(whId: string) {
  return request<{ ok: boolean }>(`/wms/warehouses/${whId}`, { method: 'DELETE' });
}

export async function getWarehouseHierarchyInBackend(whId: string) {
  return request<import('@/lib/domain').WarehouseHierarchy>(`/wms/warehouses/${whId}/hierarchy`);
}

export async function listZonesInBackend(warehouseId?: string, page = 1, pageSize = 50) {
  const qs = new URLSearchParams();
  if (warehouseId) qs.set('warehouseId', warehouseId);
  qs.set('page', String(page)); qs.set('pageSize', String(pageSize));
  return request<{ zones: import('@/lib/domain').Zone[] }>(`/wms/zones?${qs}`);
}

export async function createZoneInBackend(payload: Partial<import('@/lib/domain').Zone>) {
  return request<{ zone: import('@/lib/domain').Zone }>('/wms/zones', { method: 'POST', body: JSON.stringify(payload) });
}

export async function getZoneInBackend(zoneId: string) {
  return request<{ zone: import('@/lib/domain').Zone }>(`/wms/zones/${zoneId}`);
}

export async function updateZoneInBackend(zoneId: string, payload: Partial<import('@/lib/domain').Zone>) {
  return request<{ zone: import('@/lib/domain').Zone }>(`/wms/zones/${zoneId}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function deleteZoneInBackend(zoneId: string) {
  return request<{ ok: boolean }>(`/wms/zones/${zoneId}`, { method: 'DELETE' });
}

export async function listAislesInBackend(zoneId?: string, page = 1, pageSize = 50) {
  const qs = new URLSearchParams();
  if (zoneId) qs.set('zoneId', zoneId);
  qs.set('page', String(page)); qs.set('pageSize', String(pageSize));
  return request<{ aisles: import('@/lib/domain').Aisle[] }>(`/wms/aisles?${qs}`);
}

export async function createAisleInBackend(payload: Partial<import('@/lib/domain').Aisle>) {
  return request<{ aisle: import('@/lib/domain').Aisle }>('/wms/aisles', { method: 'POST', body: JSON.stringify(payload) });
}

export async function getAisleInBackend(aisleId: string) {
  return request<{ aisle: import('@/lib/domain').Aisle }>(`/wms/aisles/${aisleId}`);
}

export async function updateAisleInBackend(aisleId: string, payload: Partial<import('@/lib/domain').Aisle>) {
  return request<{ aisle: import('@/lib/domain').Aisle }>(`/wms/aisles/${aisleId}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function deleteAisleInBackend(aisleId: string) {
  return request<{ ok: boolean }>(`/wms/aisles/${aisleId}`, { method: 'DELETE' });
}

export async function listBinsInBackend(aisleId?: string, binType?: string, page = 1, pageSize = 50) {
  const qs = new URLSearchParams();
  if (aisleId) qs.set('aisleId', aisleId);
  if (binType) qs.set('binType', binType);
  qs.set('page', String(page)); qs.set('pageSize', String(pageSize));
  return request<{ bins: import('@/lib/domain').Bin[] }>(`/wms/bins?${qs}`);
}

export async function createBinInBackend(payload: Partial<import('@/lib/domain').Bin>) {
  return request<{ bin: import('@/lib/domain').Bin }>('/wms/bins', { method: 'POST', body: JSON.stringify(payload) });
}

export async function getBinInBackend(binId: string) {
  return request<{ bin: import('@/lib/domain').Bin }>(`/wms/bins/${binId}`);
}

export async function updateBinInBackend(binId: string, payload: Partial<import('@/lib/domain').Bin>) {
  return request<{ bin: import('@/lib/domain').Bin }>(`/wms/bins/${binId}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function deleteBinInBackend(binId: string) {
  return request<{ ok: boolean }>(`/wms/bins/${binId}`, { method: 'DELETE' });
}

export async function createBinTransferInBackend(payload: Partial<import('@/lib/domain').BinTransfer>) {
  return request<{ binTransfer: import('@/lib/domain').BinTransfer }>('/wms/bin-transfers', { method: 'POST', body: JSON.stringify(payload) });
}

export async function listBinTransfersInBackend(page = 1, pageSize = 50) {
  return request<{ binTransfers: import('@/lib/domain').BinTransfer[] }>(`/wms/bin-transfers?page=${page}&pageSize=${pageSize}`);
}

export async function allocateFifoFefoInBackend(productId: string, quantity: number, method = 'fefo') {
  return request<import('@/lib/domain').FifoFefoAllocation>('/wms/allocate', {
    method: 'POST', body: JSON.stringify({ productId, quantity, method }),
  });
}

export async function checkExpiringBatchesInBackend(days = 30) {
  const qs = new URLSearchParams({ days: String(days) });
  return request<import('@/lib/domain').ExpiringBatchesResponse>(`/wms/expiring-batches?${qs}`);
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 3: QC API
// ═══════════════════════════════════════════════════════════════════════

export async function listQcTicketsInBackend(status?: string, page = 1, pageSize = 50) {
  const qs = new URLSearchParams();
  if (status) qs.set('status', status);
  qs.set('page', String(page)); qs.set('pageSize', String(pageSize));
  return request<{ qcTickets: import('@/lib/domain').QcTicket[] }>(`/qc/tickets?${qs}`);
}

export async function createQcTicketInBackend(payload: Partial<import('@/lib/domain').QcTicket>) {
  return request<{ qcTicket: import('@/lib/domain').QcTicket }>('/qc/tickets', { method: 'POST', body: JSON.stringify(payload) });
}

export async function getQcTicketInBackend(ticketId: string) {
  return request<{ qcTicket: import('@/lib/domain').QcTicket }>(`/qc/tickets/${ticketId}`);
}

export async function updateQcTicketInBackend(ticketId: string, payload: Partial<import('@/lib/domain').QcTicket>) {
  return request<{ qcTicket: import('@/lib/domain').QcTicket }>(`/qc/tickets/${ticketId}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function closeQcTicketInBackend(ticketId: string, disposition: string) {
  return request<{ qcTicket: import('@/lib/domain').QcTicket; disposition: string }>(`/qc/tickets/${ticketId}/close`, {
    method: 'POST', body: JSON.stringify({ disposition }),
  });
}

export async function getQcDashboardInBackend() {
  return request<import('@/lib/domain').QcDashboard>('/qc/dashboard');
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 4: Costing API (AVCO / FIFO Layers)
// ═══════════════════════════════════════════════════════════════════════

export async function avcoInboundInBackend(productId: string, quantity: number, unitCost: number) {
  return request<import('@/lib/domain').AvcoResult>('/costing/avco/inbound', {
    method: 'POST', body: JSON.stringify({ productId, quantity, unitCost }),
  });
}

export async function avcoOutboundInBackend(productId: string, quantity: number) {
  return request<import('@/lib/domain').AvcoResult>('/costing/avco/outbound', {
    method: 'POST', body: JSON.stringify({ productId, quantity }),
  });
}

export async function getAvcoStatusInBackend(productId: string) {
  return request<import('@/lib/domain').AvcoStatus>(`/costing/avco/${productId}`);
}

export async function fifoAddLayerInBackend(productId: string, batchId: string, quantity: number, unitCost: number) {
  return request<import('@/lib/domain').CostLayer>('/costing/fifo/layers', {
    method: 'POST', body: JSON.stringify({ productId, batchId, quantity, unitCost }),
  });
}

export async function fifoConsumeInBackend(productId: string, quantity: number) {
  return request<import('@/lib/domain').FifoConsumption>('/costing/fifo/consume', {
    method: 'POST', body: JSON.stringify({ productId, quantity }),
  });
}

export async function getFifoLayersInBackend(productId: string) {
  return request<{ productId: string; layers: import('@/lib/domain').CostLayer[] }>(`/costing/fifo/layers/${productId}`);
}

export async function getCostLayerSummaryInBackend(productId: string) {
  return request<import('@/lib/domain').CostLayerSummary>(`/costing/summary/${productId}`);
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 1: Procurement Engine API
// ═══════════════════════════════════════════════════════════════════════

export async function analyzeReorderInBackend(productId: string, days = 90, serviceLevel = 0.95) {
  return request<import('@/lib/domain').ReorderAnalysis>(`/procurement/analyze/${productId}`, {
    method: 'POST', body: JSON.stringify({ days, serviceLevel }),
  });
}

export async function generateProcurementProposalsInBackend(days = 90, serviceLevel = 0.95) {
  return request<{ proposalsGenerated: number; proposals: import('@/lib/domain').ProcurementProposal[] }>('/procurement/generate', {
    method: 'POST', body: JSON.stringify({ days, serviceLevel }),
  });
}

export async function listProcurementProposalsInBackend(status?: string, page = 1, pageSize = 50) {
  const qs = new URLSearchParams();
  if (status) qs.set('status', status);
  qs.set('page', String(page)); qs.set('pageSize', String(pageSize));
  return request<{ proposals: import('@/lib/domain').ProcurementProposal[] }>(`/procurement/proposals?${qs}`);
}

export async function getProcurementProposalInBackend(proposalId: string) {
  return request<{ proposal: import('@/lib/domain').ProcurementProposal }>(`/procurement/proposals/${proposalId}`);
}

export async function approveProcurementProposalInBackend(proposalId: string, approvedBy = '') {
  return request<{ proposal: import('@/lib/domain').ProcurementProposal }>(`/procurement/proposals/${proposalId}/approve`, {
    method: 'POST', body: JSON.stringify({ approvedBy }),
  });
}

export async function rejectProcurementProposalInBackend(proposalId: string) {
  return request<{ proposal: import('@/lib/domain').ProcurementProposal }>(`/procurement/proposals/${proposalId}/reject`, {
    method: 'POST',
  });
}

export async function convertProposalToPoInBackend(proposalId: string) {
  return request<{ purchaseOrder: unknown; proposalId: string }>(`/procurement/proposals/${proposalId}/convert`, {
    method: 'POST',
  });
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 5: Bank Feed & Fuzzy Reconciliation API
// ═══════════════════════════════════════════════════════════════════════

export async function listBankFeedConnectionsInBackend(page = 1, pageSize = 50) {
  return request<{ bankFeedConnections: import('@/lib/domain').BankFeedConnection[] }>(`/bank-feeds/connections?page=${page}&pageSize=${pageSize}`);
}

export async function createBankFeedConnectionInBackend(payload: Partial<import('@/lib/domain').BankFeedConnection>) {
  return request<{ bankFeedConnection: import('@/lib/domain').BankFeedConnection }>('/bank-feeds/connections', { method: 'POST', body: JSON.stringify(payload) });
}

export async function getBankFeedConnectionInBackend(connId: string) {
  return request<{ bankFeedConnection: import('@/lib/domain').BankFeedConnection }>(`/bank-feeds/connections/${connId}`);
}

export async function updateBankFeedConnectionInBackend(connId: string, payload: Partial<import('@/lib/domain').BankFeedConnection>) {
  return request<{ bankFeedConnection: import('@/lib/domain').BankFeedConnection }>(`/bank-feeds/connections/${connId}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function deleteBankFeedConnectionInBackend(connId: string) {
  return request<{ ok: boolean }>(`/bank-feeds/connections/${connId}`, { method: 'DELETE' });
}

export async function parseMt940InBackend(mt940Text: string) {
  return request<import('@/lib/domain').Mt940ParseResult>('/bank-feeds/parse-mt940', {
    method: 'POST', body: JSON.stringify({ mt940Text }),
  });
}

export async function autoReconcileWithFuzzyInBackend(statementId: string) {
  return request<import('@/lib/domain').AutoReconcileResult>(`/bank-feeds/auto-reconcile/${statementId}`, {
    method: 'POST',
  });
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 6: E-Invoice & Forex API
// ═══════════════════════════════════════════════════════════════════════

export async function queueEInvoiceInBackend(referenceType: string, referenceId: string, jurisdiction = 'nepal') {
  return request<{ eInvoiceLog: import('@/lib/domain').EInvoiceLog }>('/einvoice/queue', {
    method: 'POST', body: JSON.stringify({ referenceType, referenceId, jurisdiction }),
  });
}

export async function listEInvoiceLogsInBackend(status?: string, page = 1, pageSize = 50) {
  const qs = new URLSearchParams();
  if (status) qs.set('status', status);
  qs.set('page', String(page)); qs.set('pageSize', String(pageSize));
  return request<{ eInvoiceLogs: import('@/lib/domain').EInvoiceLog[] }>(`/einvoice/logs?${qs}`);
}

export async function markEInvoiceDispatchedInBackend(logId: string, gatewayResponse = '') {
  return request<{ eInvoiceLog: import('@/lib/domain').EInvoiceLog }>(`/einvoice/logs/${logId}/dispatch`, {
    method: 'POST', body: JSON.stringify({ gatewayResponse }),
  });
}

export async function markEInvoiceFailedInBackend(logId: string, errorMessage = '') {
  return request<{ eInvoiceLog: import('@/lib/domain').EInvoiceLog }>(`/einvoice/logs/${logId}/fail`, {
    method: 'POST', body: JSON.stringify({ errorMessage }),
  });
}

export async function calculateUnrealizedForexInBackend() {
  return request<import('@/lib/domain').ForexCalculateResult>('/forex/calculate', { method: 'POST' });
}

export async function listForexValuationsInBackend(page = 1, pageSize = 50) {
  return request<{ forexValuations: import('@/lib/domain').ForexValuation[] }>(`/forex/valuations?page=${page}&pageSize=${pageSize}`);
}

export async function getForexSummaryInBackend() {
  return request<import('@/lib/domain').ForexSummary>('/forex/summary');
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 7: Labor & Machine Tracking API
// ═══════════════════════════════════════════════════════════════════════

export async function clockInLaborInBackend(payload: Partial<import('@/lib/domain').WorkOrderLabor>) {
  return request<{ workOrderLabor: import('@/lib/domain').WorkOrderLabor }>('/labor/clock-in', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function clockOutLaborInBackend(laborId: string) {
  return request<{ workOrderLabor: import('@/lib/domain').WorkOrderLabor }>(`/labor/clock-out/${laborId}`, {
    method: 'POST',
  });
}

export async function listWorkOrderLaborsInBackend(workOrderId?: string, page = 1, pageSize = 50) {
  const qs = new URLSearchParams();
  if (workOrderId) qs.set('workOrderId', workOrderId);
  qs.set('page', String(page)); qs.set('pageSize', String(pageSize));
  return request<{ workOrderLabors: import('@/lib/domain').WorkOrderLabor[] }>(`/labor/entries?${qs}`);
}

export async function getWorkOrderLaborInBackend(laborId: string) {
  return request<{ workOrderLabor: import('@/lib/domain').WorkOrderLabor }>(`/labor/entries/${laborId}`);
}

export async function deleteWorkOrderLaborInBackend(laborId: string) {
  return request<{ ok: boolean }>(`/labor/entries/${laborId}`, { method: 'DELETE' });
}

export async function recordMachineRunInBackend(payload: Partial<import('@/lib/domain').MachineRunLog>) {
  return request<{ machineRunLog: import('@/lib/domain').MachineRunLog }>('/labor/machine-runs', {
    method: 'POST', body: JSON.stringify(payload),
  });
}

export async function listMachineRunLogsInBackend(workOrderId?: string, machineId?: string, page = 1, pageSize = 50) {
  const qs = new URLSearchParams();
  if (workOrderId) qs.set('workOrderId', workOrderId);
  if (machineId) qs.set('machineId', machineId);
  qs.set('page', String(page)); qs.set('pageSize', String(pageSize));
  return request<{ machineRunLogs: import('@/lib/domain').MachineRunLog[] }>(`/labor/machine-runs?${qs}`);
}

export async function getMachineRunLogInBackend(logId: string) {
  return request<{ machineRunLog: import('@/lib/domain').MachineRunLog }>(`/labor/machine-runs/${logId}`);
}

export async function deleteMachineRunLogInBackend(logId: string) {
  return request<{ ok: boolean }>(`/labor/machine-runs/${logId}`, { method: 'DELETE' });
}

export async function getWorkOrderCostSummaryInBackend(workOrderId: string) {
  return request<import('@/lib/domain').WorkOrderCostSummary>(`/labor/work-order-cost/${workOrderId}`);
}

// ═══════════════════════════════════════════════════════════════════════
// Notifications API
// ═══════════════════════════════════════════════════════════════════════

export async function listNotifications(limit?: number, offset?: number) {
  const search = new URLSearchParams();
  if (limit) search.set('limit', String(limit));
  if (offset) search.set('offset', String(offset));
  const qs = search.toString();
  return request<{ notifications: Array<{ id: string; type: string; title: string; body: string; actionUrl: string; readAt: string | null; createdAt: string }> }>(`/notifications${qs ? `?${qs}` : ''}`);
}

export async function markNotificationRead(notificationId: string) {
  return request<{ ok: boolean }>(`/notifications/${notificationId}/read`, { method: 'POST' });
}

export async function markAllNotificationsRead() {
  return request<{ ok: boolean }>('/notifications/read-all', { method: 'POST' });
}

// ═══════════════════════════════════════════════════════════════════════
// Documents / File API
// ═══════════════════════════════════════════════════════════════════════

export async function uploadDocument(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  const token = _storeGetState?.()?.session?.accessToken;
  const headers: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const response = await fetch(apiUrl('/documents/upload'), {
    method: 'POST',
    credentials: 'include',
    headers,
    body: formData,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) {
      const refreshed = await _tryRefreshToken();
      if (refreshed) return uploadDocument(file);
    }
    throw new Error(payload.error ?? `Upload failed with status ${response.status}`);
  }
  return payload as { document: import('@/lib/domain').DocumentAttachment; bootstrap: BackendBootstrap };
}

export async function listDocuments() {
  return request<{ documents: import('@/lib/domain').DocumentAttachment[] }>('/documents');
}

export async function deleteDocument(documentId: string) {
  return request<{ ok: boolean }>(`/documents/${documentId}`, { method: 'DELETE' });
}

// ── AI Advisor ──────────────────────────────────────────────────────────────

export interface AdvisorInsight {
  type: string;
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical';
  action: string;
}

export interface AdvisorRecommendation {
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  category: string;
}

export interface AdvisorHealthScore {
  score: number;
  grade: string;
  max_score: number;
  components: Record<string, number>;
  reasons: string[];
  period: { this_month: string; last_month: string; today: string };
}

export interface AdvisorSnapshot {
  period: { this_month: string; last_month: string; today: string };
  revenue: { today: number; this_month: number; last_month: number; growth_pct: number };
  expenses: { this_month: number };
  sales_count: { this_month: number; today: number; total: number };
  customers: { total: number; active_this_month: number; top_5: Array<{ name: string; totalSpent: number }> };
  inventory: { total_items: number; low_stock_count: number; low_stock_items: string[]; total_value: number };
  unpaid_invoices_count: number;
}

export async function fetchAdvisorInsights(): Promise<AdvisorInsight[]> {
  const response = await request<{ insights: AdvisorInsight[]; total: number }>('/advisor/insights');
  return response.insights ?? [];
}

export async function fetchAdvisorRecommendations(): Promise<AdvisorRecommendation[]> {
  const response = await request<{ recommendations: AdvisorRecommendation[]; total: number }>('/advisor/recommendations');
  return response.recommendations ?? [];
}

export async function fetchAdvisorSummary(): Promise<string> {
  const response = await request<{ summary: string }>('/advisor/summary');
  return response.summary ?? '';
}

export async function fetchAdvisorSnapshot(): Promise<AdvisorSnapshot | null> {
  try {
    const response = await request<{ snapshot: AdvisorSnapshot }>('/advisor/snapshot');
    return response.snapshot ?? null;
  } catch {
    return null;
  }
}

export async function fetchAdvisorAll(): Promise<{
  insights: AdvisorInsight[];
  recommendations: AdvisorRecommendation[];
  summary: string;
  snapshot: AdvisorSnapshot | null;
  health_score: AdvisorHealthScore | null;
}> {
  const response = await request<{
    insights: AdvisorInsight[];
    recommendations: AdvisorRecommendation[];
    summary: string;
    snapshot: AdvisorSnapshot;
    health_score: AdvisorHealthScore;
  }>('/advisor/all');
  return {
    insights: response.insights ?? [],
    recommendations: response.recommendations ?? [],
    summary: response.summary ?? '',
    snapshot: response.snapshot ?? null,
    health_score: response.health_score ?? null,
  };
}

export async function fetchAdvisorHealth(): Promise<{ ollama_available: boolean; gemini_available: boolean; model: string }> {
  return request('/advisor/health');
}

export interface AdvisorPluginRecommendation {
  slug: string;
  name: string;
  priority: number;
  impact: 'high' | 'medium' | 'low';
  reason: string;
  estimatedBenefit: string;
  estimatedRevenueIncrease?: string;
}

export async function fetchAdvisorPluginRecommendations(): Promise<AdvisorPluginRecommendation[]> {
  try {
    const response = await request<{ recommendations: AdvisorPluginRecommendation[]; total: number }>('/advisor/plugin-recommendations');
    return response.recommendations ?? [];
  } catch {
    return [];
  }
}

export interface InstallRecommendedResult {
  installed: Array<{ slug: string; status: string }>;
  failed: Array<{ slug: string; error: string }>;
  totalRequested: number;
  totalInstalled: number;
}

export async function installRecommendedPlugins(): Promise<InstallRecommendedResult> {
  return request('/advisor/install-recommended', { method: 'POST' });
}

export interface AdvisorChatResult {
  query: string;
  answer: string;
  dataPoints: Array<{ label: string; value: string }>;
}

export async function advisorChat(query: string): Promise<AdvisorChatResult> {
  return request('/advisor/chat', {
    method: 'POST',
    body: JSON.stringify({ query }),
  });
}

export async function fetchAdvisorHealthScore(): Promise<AdvisorHealthScore | null> {
  try {
    const response = await request<{ health_score: AdvisorHealthScore }>('/advisor/health-score');
    return response.health_score ?? null;
  } catch {
    return null;
  }
}

export async function refreshAdvisor(): Promise<{
  insights: AdvisorInsight[];
  recommendations: AdvisorRecommendation[];
  summary: string;
}> {
  return request('/advisor/refresh', { method: 'POST' });
}

export interface FraudAlert {
  type: string;
  severity: 'high' | 'medium' | 'low';
  score: number;
  title: string;
  description: string;
  suggestedAction: string;
}

export interface FraudDetectionResult {
  fraudAlerts: FraudAlert[];
  alertCount: number;
  highCount: number;
  mediumCount: number;
}

export async function fetchFraudAlerts(): Promise<FraudDetectionResult> {
  try {
    return await request<FraudDetectionResult>('/advisor/fraud-alerts');
  } catch {
    return { fraudAlerts: [], alertCount: 0, highCount: 0, mediumCount: 0 };
  }
}

export interface TaxSuggestion {
  type: string;
  priority: 'high' | 'medium' | 'low' | 'critical';
  title: string;
  description: string;
  estimatedBenefit: string;
}

export interface TaxSuggestionResult {
  taxSuggestions: TaxSuggestion[];
  suggestionCount: number;
}

export async function fetchTaxSuggestions(): Promise<TaxSuggestionResult> {
  try {
    return await request<TaxSuggestionResult>('/advisor/tax-suggestions');
  } catch {
    return { taxSuggestions: [], suggestionCount: 0 };
  }
}

export interface ChurnPrediction {
  customerName: string;
  riskScore: number;
  severity: 'high' | 'medium' | 'low';
  daysSinceLastOrder: number;
  totalOrders: number;
  totalSpent: number;
  averageOrderValue: number;
  reasons: string[];
  phone: string;
  email: string;
}

export interface ForecastResult {
  revenueForecast: {
    next30Days: number;
    dailyAverage: number;
    movingAverage7Day: number[];
  };
  salesForecast: {
    next7Days: number;
    dailyAverage: number;
  };
  monthlyProjection: {
    currentMonth: number;
    projectedEndOfMonth: number;
    daysElapsed: number;
  };
  trend: {
    direction: 'up' | 'down' | 'stable';
    percentage: number;
    confidence: 'high' | 'medium' | 'low';
  };
  inventoryForecast: {
    lowStockCount: number;
    restockRecommendations: Array<{
      productName: string;
      currentStock: number;
      dailyDemand: number;
      suggestedRestockQty: number;
    }>;
  };
  topProducts: Array<{ name: string; sold: number }>;
  period: { startDate: string; endDate: string; totalDays: number };
}

export async function fetchForecast(): Promise<ForecastResult | null> {
  try {
    return await request<ForecastResult>('/advisor/forecast');
  } catch {
    return null;
  }
}

export interface ChurnPredictionResult {
  churnPredictions: ChurnPrediction[];
  totalAtRisk: number;
  highRiskCount: number;
  totalCustomers: number;
  churnRate: number;
}

export async function fetchChurnPredictions(): Promise<ChurnPredictionResult> {
  try {
    return await request<ChurnPredictionResult>('/advisor/churn-prediction');
  } catch {
    return { churnPredictions: [], totalAtRisk: 0, highRiskCount: 0, totalCustomers: 0, churnRate: 0 };
  }
}
