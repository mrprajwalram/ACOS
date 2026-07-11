import { getUseCaseTemplatesByIndustryAndStage } from '@/modules/knowledge-repository/service/content-service';

import type { UseCaseTemplate } from '../domain/types';

/**
 * Library lookup — returns matching templates for a given industry + value chain stage.
 * Used for pre-populating suggestions before AI generation.
 */
export async function getTemplateSuggestions(
  industry: string,
  valueChainStage?: string,
): Promise<UseCaseTemplate[]> {
  const rows = await getUseCaseTemplatesByIndustryAndStage(industry, valueChainStage);
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    industry: row.industry,
    valueChainStage: row.valueChainStage,
    businessFunction: row.businessFunction,
    aiPattern: row.aiPattern,
    valueDriver: row.valueDriver,
    complexity: row.complexity,
    dataRequirementsJson: row.dataRequirementsJson,
    recommendedEnablersJson: row.recommendedEnablersJson,
    valueHypothesis: row.valueHypothesis,
    version: row.version,
  }));
}

export const useCaseTemplateService = { getTemplateSuggestions };
