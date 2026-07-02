'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import {
  getPlatformBootstrap,
  getPlans,
  getPlanFeatures,
  deletePlatformOrganization,
  deletePlatformAdmin,
  deletePlatformFeatureFlag,
  deletePlatformSupportTicket,
  revokePlatformSession,
  type PlatformBootstrap,
} from '@/lib/api';

// ── Query keys ─────────────────────────────────────────────────────────

export const platformKeys = {
  bootstrap: (token?: string | null) => ['platform', 'bootstrap', token] as const,
  plans: ['platform', 'plans'] as const,
  features: ['platform', 'features'] as const,
};

// ── Bootstrap query ────────────────────────────────────────────────────

export function usePlatformBootstrapQuery(accessToken?: string | null) {
  return useQuery({
    queryKey: platformKeys.bootstrap(accessToken),
    queryFn: async () => {
      if (!accessToken) throw new Error('No access token');
      return getPlatformBootstrap(accessToken);
    },
    enabled: !!accessToken,
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchInterval: 30_000,
    retry: 1,
  });
}

// ── Cache update helper (inline mutations use this) ────────────────────

export function useUpdateBootstrapCache() {
  const queryClient = useQueryClient();
  return useCallback(
    (accessToken: string, newBootstrap: PlatformBootstrap) => {
      queryClient.setQueryData(platformKeys.bootstrap(accessToken), newBootstrap);
    },
    [queryClient],
  );
}

// ── Plans and features queries (for PlatformPlansManager) ──────────────

export function usePlansQuery() {
  return useQuery({
    queryKey: platformKeys.plans,
    queryFn: async () => {
      const res = await getPlans();
      return res.plans ?? [];
    },
    staleTime: 60_000,
    gcTime: 10 * 60_000,
  });
}

export function usePlanFeaturesQuery() {
  return useQuery({
    queryKey: platformKeys.features,
    queryFn: async () => {
      const res = await getPlanFeatures();
      return res.features ?? [];
    },
    staleTime: 60_000,
    gcTime: 10 * 60_000,
  });
}

// ── Pre-built mutation hooks for delete operations ─────────────────────
// These all follow the same pattern: mutate with accessToken, update bootstrap cache.

function useBootstrapDeleteMutation<TArgs>(
  mutationFn: (token: string, args: TArgs) => Promise<{ bootstrap: PlatformBootstrap }>,
) {
  const updateCache = useUpdateBootstrapCache();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ token, args }: { token: string; args: TArgs }) => {
      const result = await mutationFn(token, args);
      return { token, bootstrap: result.bootstrap };
    },
    onSuccess: ({ token, bootstrap }) => {
      updateCache(token, bootstrap);
    },
    onError: () => {
      // Invalidate on error so next read is fresh
      queryClient.invalidateQueries({ queryKey: ['platform', 'bootstrap'] });
    },
  });
}

export function useDeleteOrganizationMutation() {
  return useBootstrapDeleteMutation<string>(
    (token, orgId) => deletePlatformOrganization(token, orgId),
  );
}

export function useDeleteAdminMutation() {
  return useBootstrapDeleteMutation<string>(
    (token, adminId) => deletePlatformAdmin(token, adminId),
  );
}

export function useDeleteFeatureFlagMutation() {
  return useBootstrapDeleteMutation<string>(
    (token, flagId) => deletePlatformFeatureFlag(token, flagId),
  );
}

export function useDeleteTicketMutation() {
  return useBootstrapDeleteMutation<string>(
    (token, ticketId) => deletePlatformSupportTicket(token, ticketId),
  );
}

export function useRevokeSessionMutation() {
  return useBootstrapDeleteMutation<string>(
    (token, sessionId) => revokePlatformSession(token, sessionId),
  );
}
