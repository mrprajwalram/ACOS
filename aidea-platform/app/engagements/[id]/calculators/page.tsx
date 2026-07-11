import { notFound } from 'next/navigation';

import { resolveAuthContext } from '@/lib/auth';
import { EngagementBreadcrumb } from '@/components/layout/engagement-breadcrumb';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/engagement/empty-state';
import { businessCaseService } from '@/modules/calculator/service/business-case-service';
import { calculatorTemplateService } from '@/modules/calculator/service/calculator-template-service';
import { BusinessCaseSummary } from '@/modules/calculator/ui/business-case-summary';
import { CalculatorForm } from '@/modules/calculator/ui/calculator-form';
import { engagementService } from '@/modules/engagement/service/engagement-service';
import { useCaseRepository } from '@/modules/use-case-discovery/repository/use-case-repository';

type PageProps = { params: Promise<{ id: string }> };

export default async function CalculatorsPage({ params }: PageProps) {
  const ctx = await resolveAuthContext();
  const { id } = await params;

  const engagement = await engagementService.getEngagement(id, ctx);
  if (!engagement) notFound();

  const [templates, useCases, businessCases] = await Promise.all([
    calculatorTemplateService.listCalculatorTemplates(),
    useCaseRepository.getUseCasesForEngagement(id, ctx.tenantId),
    businessCaseService.getBusinessCasesForEngagement(id, ctx.tenantId),
  ]);

  return (
    <div className="space-y-6">
      <EngagementBreadcrumb
        crumbs={[
          { label: 'Engagements', href: '/engagements' },
          { label: engagement.name, href: `/engagements/${id}` },
          { label: 'Calculators' },
        ]}
      />
      <PageHeader title="Calculator & Business Case" subtitle="Estimate investment, benefit, and payback for a use case" />

      <CalculatorForm templates={templates} useCases={useCases.map((uc) => ({ id: uc.id, title: uc.title }))} />

      {businessCases.length > 0 ? (
        <div className="space-y-4">
          <h3 className="font-semibold">Generated Business Cases</h3>
          {businessCases.map((bc) => (
            <BusinessCaseSummary
              key={bc.id}
              businessCase={{
                id: bc.id,
                engagementId: bc.engagementId,
                tenantId: bc.tenantId,
                useCaseId: bc.useCaseId,
                calculatorTemplateId: bc.calculatorTemplateId,
                inputsJson: bc.inputsJson,
                outputsJson: bc.outputsJson,
                assumptionsJson: bc.assumptionsJson,
                investmentLow: bc.investmentLow,
                investmentHigh: bc.investmentHigh,
                benefitLow: bc.benefitLow,
                benefitHigh: bc.benefitHigh,
                currency: bc.currency,
                paybackLowMonths: bc.paybackLowMonths,
                paybackHighMonths: bc.paybackHighMonths,
                roiRange: bc.roiRange,
                narrative: bc.narrative,
                confidenceLevel: bc.confidenceLevel,
                status: bc.status,
                version: bc.version,
                generatedAt: bc.generatedAt,
                updatedAt: bc.updatedAt,
              }}
            />
          ))}
        </div>
      ) : (
        <EmptyState message="No business cases generated yet — fill out the calculator above to get started" />
      )}
    </div>
  );
}
