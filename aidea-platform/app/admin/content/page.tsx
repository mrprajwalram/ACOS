import { count, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';

import { assessmentQuestions, useCaseTemplates } from '@/db/schema';
import { resolveAuthContext } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { PageHeader } from '@/components/layout/page-header';
import {
  getActiveAssessmentTemplate,
  getAllCalculatorTemplates,
  getDimensionsByTemplateId,
  getFrameworks,
  getMaturityBands,
} from '@/modules/knowledge-repository/service/content-service';
import { getTemplatesByIndustry } from '@/modules/assessment/service/template-service';
import { ContentLibrary, type ContentLibraryData } from '@/modules/knowledge-repository/ui/content-library';
import { TemplateManager, type TemplateSummary } from '@/modules/knowledge-repository/ui/template-manager';

export default async function AdminContentPage() {
  const ctx = await resolveAuthContext();
  if (ctx.role !== 'PLATFORM_ADMIN') redirect('/dashboard');

  const db = getDb();
  const genericTemplate = await getActiveAssessmentTemplate();
  const [dimensions, maturityBands, frameworks, useCaseTemplateCountRows, calculatorTemplates, templates] =
    await Promise.all([
      genericTemplate ? getDimensionsByTemplateId(genericTemplate.id) : Promise.resolve([]),
      getMaturityBands(),
      getFrameworks('ACTIVE'),
      db.select({ value: count() }).from(useCaseTemplates),
      getAllCalculatorTemplates(),
      getTemplatesByIndustry(),
    ]);

  const contentData: ContentLibraryData = {
    dimensions,
    maturityBands,
    frameworks,
    useCaseTemplateCount: useCaseTemplateCountRows[0]?.value ?? 0,
    calculatorTemplateCount: calculatorTemplates.length,
  };

  const templateSummaries: TemplateSummary[] = await Promise.all(
    templates.map(async (template) => {
      const templateDimensions = await getDimensionsByTemplateId(template.id);
      const questionCountRows = await db
        .select({ dimensionId: assessmentQuestions.dimensionId, value: count() })
        .from(assessmentQuestions)
        .where(eq(assessmentQuestions.templateId, template.id))
        .groupBy(assessmentQuestions.dimensionId);
      const countByDimension = new Map(questionCountRows.map((r) => [r.dimensionId, r.value]));

      return {
        id: template.id,
        name: template.name,
        version: template.version,
        industry: template.industry,
        status: template.status,
        dimensionQuestionCounts: templateDimensions.map((dim) => ({
          dimensionName: dim.name,
          questionCount: countByDimension.get(dim.id) ?? 0,
        })),
      };
    }),
  );

  return (
    <div className="space-y-8">
      <PageHeader title="Knowledge Repository" subtitle="Seeded content powering the platform" />
      <ContentLibrary data={contentData} />
      <div>
        <h2 className="mb-4 text-lg font-semibold">Assessment Templates</h2>
        <TemplateManager templates={templateSummaries} />
      </div>
    </div>
  );
}
