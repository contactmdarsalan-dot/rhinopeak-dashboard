import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  usePlatformBootstrapQuery,
  platformKeys,
} from '@/lib/hooks/usePlatformQueries';
import type { PlatformBootstrap } from '@/lib/api';

export function useBootstrap(accessToken: string | undefined) {
  const query = usePlatformBootstrapQuery(accessToken);
  return {
    ...query,
    data: query.data ?? null,
    isLoading: !!accessToken && query.isLoading,
    isError: query.isError,
    error: query.error,
  };
}

export function useUpdateBootstrapCache() {
  const queryClient = useQueryClient();

  return useCallback(
    (accessToken: string, data: PlatformBootstrap) => {
      queryClient.setQueryData(platformKeys.bootstrap(accessToken), data);
    },
    [queryClient],
  );
}
