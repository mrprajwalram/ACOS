import { businessCaseRepository } from '../repository/calculator-repository';
import type { CalculatorResult } from './calculator-template-service';
import { runCalculator } from './calculator-template-service';

import type { BusinessCaseOutput } from '@/lib/agents/business-case/schema';

export type SaveBusinessCaseInput = {
  engagementId: string;
  tenantId: string;
  useCaseId?: string;
  calculatorTemplateId: string;
  calculatorOutput: CalculatorResult;
  agentOutput: BusinessCaseOutput;
  artifactId: string;
};

async function save(input: SaveBusinessCaseInput) {
  return businessCaseRepository.createBusinessCase({
    engagementId: input.engagementId,
    tenantId: input.tenantId,
    useCaseId: input.useCaseId,
    calculatorTemplateId: input.calculatorTemplateId,
    inputsJson: input.calculatorOutput.inputsJson,
    outputsJson: input.calculatorOutput.outputsJson,
    assumptionsJson: input.agentOutput.assumptions,
    investmentLow: input.agentOutput.estimated_investment_range.low,
    investmentHigh: input.agentOutput.estimated_investment_range.high,
    benefitLow: input.agentOutput.estimated_benefit_range.low,
    benefitHigh: input.agentOutput.estimated_benefit_range.high,
    currency: input.calculatorOutput.currency,
    paybackLowMonths: input.agentOutput.payback_period_months.low,
    paybackHighMonths: input.agentOutput.payback_period_months.high,
    narrative: input.agentOutput.business_case_summary,
    confidenceLevel: input.agentOutput.confidence_score,
    status: 'GENERATED',
    version: '1',
  });
}

export const businessCaseService = {
  runCalculator,
  save,
  getBusinessCasesForEngagement: businessCaseRepository.listBusinessCasesForEngagement,
};
