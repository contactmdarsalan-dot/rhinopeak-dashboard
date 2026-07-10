'use client';

import { PageShell } from '@/components/ui/PageShell';
import { PluginsMarketplacePage } from '@/components/pages/PluginsMarketplacePage';

export default function MarketplaceRoute() {
  return (
    <PageShell hideHeader>
      <PluginsMarketplacePage />
    </PageShell>
  );
}
