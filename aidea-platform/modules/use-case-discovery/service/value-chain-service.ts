import { getValueChainMap as getValueChainMapRow } from '@/modules/knowledge-repository/service/content-service';

import type { ValueChainMap } from '../domain/types';

/**
 * Retrieves the value chain map for a given industry, falling back to the generic 'OTHER'
 * map when no industry-specific map exists. `companyType` mirrors `industry` in every
 * seeded `value_chain_maps` row (confirmed against `data/seed/value-chain-maps.json` —
 * e.g. `{industry: 'SAAS', companyType: 'SAAS'}`, not derived from company size), matching
 * the exact lookup `getValueChainMap(industry, industry)` already used by the proven
 * `generate-use-case-portfolio` workflow. `companySize` is accepted for API stability but
 * intentionally unused — see git history if per-size value chain maps are added later.
 */
export async function getValueChainForEngagement(
  industry: string,
  _companySize?: string | null,
): Promise<ValueChainMap | null> {
  const row = await getValueChainMapRow(industry, industry);
  if (row) return { id: row.id, industry: row.industry, companyType: row.companyType, version: row.version, stages: row.stagesJson };

  const fallback = await getValueChainMapRow('OTHER', 'OTHER');
  if (!fallback) return null;
  return { id: fallback.id, industry, companyType: fallback.companyType, version: fallback.version, stages: fallback.stagesJson };
}

export const valueChainService = { getValueChainForEngagement };
