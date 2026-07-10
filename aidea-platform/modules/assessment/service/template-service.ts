import { and, asc, eq } from 'drizzle-orm';

import { assessmentTemplates } from '@/db/schema';
import { getDb } from '@/lib/db';
import {
  getActiveAssessmentTemplate,
  getDimensionsByTemplateId,
  getQuestionsByDimensionAndPersona,
} from '@/modules/knowledge-repository/service/content-service';

import type { AssessmentDimension, AssessmentQuestion, AssessmentTemplate } from '../domain/types';

/**
 * Returns a template hydrated with dimensions and the questions visible to `persona`.
 * `persona = null` returns only persona-agnostic questions (used for template previews).
 */
export async function getTemplateWithQuestions(
  templateId: string,
  persona: string | null,
): Promise<AssessmentTemplate | null> {
  const db = getDb();
  const template = await db.query.assessmentTemplates.findFirst({
    where: eq(assessmentTemplates.id, templateId),
  });
  if (!template) return null;

  const dimensions = await getDimensionsByTemplateId(templateId);
  const questions = await getQuestionsByDimensionAndPersona(templateId, persona);

  const hydratedDimensions: AssessmentDimension[] = dimensions.map((dim) => ({
    id: dim.id,
    name: dim.name,
    description: dim.description,
    weight: dim.weight,
    displayOrder: dim.displayOrder,
    questions: questions
      .filter((q) => q.dimensionId === dim.id)
      .map((q): AssessmentQuestion => ({
        id: q.id,
        dimensionId: q.dimensionId,
        persona: q.persona,
        questionText: q.questionText,
        questionType: q.questionType,
        options: q.optionsJson ?? null,
        weight: q.weight,
        guidanceText: q.guidanceText,
        evidenceRequired: q.evidenceRequired,
        displayOrder: q.displayOrder,
      })),
  }));

  return {
    id: template.id,
    name: template.name,
    version: template.version,
    industry: template.industry,
    description: template.description,
    status: template.status,
    dimensions: hydratedDimensions,
  };
}

export async function getTemplatesByIndustry(industry?: string) {
  const db = getDb();
  if (industry) {
    const rows = await db
      .select()
      .from(assessmentTemplates)
      .where(and(eq(assessmentTemplates.status, 'ACTIVE'), eq(assessmentTemplates.industry, industry)))
      .orderBy(asc(assessmentTemplates.name));
    if (rows.length > 0) return rows;
  }
  return db
    .select()
    .from(assessmentTemplates)
    .where(eq(assessmentTemplates.status, 'ACTIVE'))
    .orderBy(asc(assessmentTemplates.name));
}

export { getActiveAssessmentTemplate };
