import { and, asc, desc, eq, isNull, or } from 'drizzle-orm';

import {
  assessmentDimensions,
  assessmentQuestions,
  assessmentTemplates,
  calculatorTemplates,
  frameworks,
  maturityBands,
  riskModels,
  useCaseTemplates,
  valueChainMaps,
} from '@/db/schema';
import { getDb } from '@/lib/db';

import type { FrameworkDefinition } from '../domain/types';

const GENERIC_TEMPLATE_ID = 'template_product40_v1';

/**
 * Returns the active assessment template for a given industry, falling back
 * to the generic Product 4.0 template when no industry-specific template exists.
 */
export async function getActiveAssessmentTemplate(industry?: string) {
  const db = getDb();

  if (industry) {
    const industryTemplate = await db.query.assessmentTemplates.findFirst({
      where: and(eq(assessmentTemplates.status, 'ACTIVE'), eq(assessmentTemplates.industry, industry)),
    });
    if (industryTemplate) return industryTemplate;
  }

  const generic = await db.query.assessmentTemplates.findFirst({
    where: and(eq(assessmentTemplates.status, 'ACTIVE'), isNull(assessmentTemplates.industry)),
  });
  if (generic) return generic;

  // Last-resort fallback: any active template (keeps the platform usable if seed data changes).
  return db.query.assessmentTemplates.findFirst({
    where: eq(assessmentTemplates.status, 'ACTIVE'),
  });
}

export async function getAllAssessmentTemplates() {
  const db = getDb();
  return db.select().from(assessmentTemplates);
}

export async function getAssessmentTemplateById(id: string) {
  const db = getDb();
  return db.query.assessmentTemplates.findFirst({ where: eq(assessmentTemplates.id, id) });
}

export async function getDimensionsByTemplateId(templateId: string) {
  const db = getDb();
  return db
    .select()
    .from(assessmentDimensions)
    .where(eq(assessmentDimensions.templateId, templateId))
    .orderBy(asc(assessmentDimensions.displayOrder));
}

/**
 * Returns questions for a template visible to a given persona: persona-specific
 * questions plus persona-agnostic ("shown to everyone") questions.
 */
export async function getQuestionsByDimensionAndPersona(templateId: string, persona: string | null) {
  const db = getDb();
  const personaCondition = persona
    ? or(eq(assessmentQuestions.persona, persona), isNull(assessmentQuestions.persona))
    : isNull(assessmentQuestions.persona);

  return db
    .select()
    .from(assessmentQuestions)
    .where(and(eq(assessmentQuestions.templateId, templateId), personaCondition))
    .orderBy(asc(assessmentQuestions.displayOrder));
}

export async function getMaturityBands() {
  const db = getDb();
  return db.select().from(maturityBands).orderBy(asc(maturityBands.minScore));
}

export async function getFrameworks(status: 'ACTIVE' | 'DEPRECATED' = 'ACTIVE') {
  const db = getDb();
  const rows = await db.select().from(frameworks).where(eq(frameworks.status, status));
  return rows.map(toFrameworkDefinition);
}

export async function getFrameworkById(id: string): Promise<FrameworkDefinition | null> {
  const db = getDb();
  const row = await db.query.frameworks.findFirst({ where: eq(frameworks.id, id) });
  return row ? toFrameworkDefinition(row) : null;
}

function toFrameworkDefinition(row: typeof frameworks.$inferSelect): FrameworkDefinition {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    xAxisName: row.xAxisName,
    yAxisName: row.yAxisName,
    xAxisSourceMetric: row.xAxisSourceMetric,
    yAxisSourceMetric: row.yAxisSourceMetric,
    quadrantRules: row.quadrantRulesJson,
    version: row.version,
  };
}

export async function getUseCaseTemplatesByIndustryAndStage(industry: string, valueChainStage?: string) {
  const db = getDb();
  const conditions = [eq(useCaseTemplates.industry, industry)];
  if (valueChainStage) conditions.push(eq(useCaseTemplates.valueChainStage, valueChainStage));
  return db
    .select()
    .from(useCaseTemplates)
    .where(and(...conditions));
}

export async function getCalculatorTemplateById(id: string) {
  const db = getDb();
  return db.query.calculatorTemplates.findFirst({ where: eq(calculatorTemplates.id, id) });
}

export async function getAllCalculatorTemplates() {
  const db = getDb();
  return db.select().from(calculatorTemplates);
}

/**
 * Returns the risk model matching `id`, or the most recently created model
 * when no id is supplied (the seed data ships exactly one, but this keeps
 * the contract stable if multiple versions are added later).
 */
export async function getRiskModel(id?: string) {
  const db = getDb();
  if (id) {
    return db.query.riskModels.findFirst({ where: eq(riskModels.id, id) });
  }
  const [latest] = await db.select().from(riskModels).orderBy(desc(riskModels.createdAt)).limit(1);
  return latest ?? null;
}

export async function getValueChainMap(industry: string, companyType: string) {
  const db = getDb();
  return db.query.valueChainMaps.findFirst({
    where: and(eq(valueChainMaps.industry, industry), eq(valueChainMaps.companyType, companyType)),
  });
}

export const GENERIC_ASSESSMENT_TEMPLATE_ID = GENERIC_TEMPLATE_ID;
