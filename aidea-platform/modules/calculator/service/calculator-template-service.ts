import { getAllCalculatorTemplates, getCalculatorTemplateById } from '@/modules/knowledge-repository/service/content-service';

import type { CalculatorTemplate } from '../domain/types';
import { safeEvaluate } from './safe-evaluate';

export type CalculatorResult = {
  inputsJson: Record<string, unknown>;
  outputsJson: Record<string, number>;
  investmentLow: number;
  investmentHigh: number;
  benefitLow: number;
  benefitHigh: number;
  paybackLowMonths: number;
  paybackHighMonths: number;
  currency: string;
  confidenceLevel: number;
};

export class CalculatorTemplateNotFoundError extends Error {
  readonly code = 'NOT_FOUND';
  constructor(id: string) {
    super(`Calculator template not found: ${id}`);
    this.name = 'CalculatorTemplateNotFoundError';
  }
}

export class CalculatorValidationError extends Error {
  readonly code = 'VALIDATION_FAILED';
  constructor(missingFields: string[]) {
    super(`Missing required calculator inputs: ${missingFields.join(', ')}`);
    this.name = 'CalculatorValidationError';
  }
}

type InputFieldDef = { required?: boolean; default?: number | string };

/**
 * Runs a seeded calculator template deterministically: fills in declared inputs from
 * `assumptions` (falling back to the template's declared defaults), then evaluates each
 * formula expression in declared order via the safe (no eval()) expression parser.
 * Later formula keys may reference earlier ones, matching how `calculator-templates.json`
 * is authored (e.g. `roi` and `paybackMonths` are independent, but nothing stops a future
 * template from chaining).
 */
export async function runCalculator(
  calculatorTemplateId: string,
  assumptions: Record<string, unknown>,
  currency = 'USD',
): Promise<CalculatorResult> {
  const template = await getCalculatorTemplateById(calculatorTemplateId);
  if (!template) throw new CalculatorTemplateNotFoundError(calculatorTemplateId);

  const inputsSchema = template.inputsSchemaJson as Record<string, InputFieldDef>;

  const missing = Object.entries(inputsSchema)
    .filter(([key, field]) => field?.required && assumptions[key] === undefined && typeof field?.default !== 'number')
    .map(([key]) => key);
  if (missing.length > 0) throw new CalculatorValidationError(missing);

  const variables: Record<string, number> = {};

  for (const [key, field] of Object.entries(inputsSchema)) {
    const provided = assumptions[key];
    if (typeof provided === 'number') {
      variables[key] = provided;
    } else if (provided !== undefined && provided !== null) {
      variables[key] = parseFloat(String(provided)) || 0;
    } else if (typeof field?.default === 'number') {
      variables[key] = field.default;
    } else {
      variables[key] = 0;
    }
  }
  // Defensive: carry through any caller-supplied numeric assumption not declared on the
  // template so formulas can still reference it.
  for (const [key, value] of Object.entries(assumptions)) {
    if (key in variables) continue;
    variables[key] = typeof value === 'number' ? value : parseFloat(String(value)) || 0;
  }

  const formula = template.formulaJson as Record<string, string>;
  const outputsJson: Record<string, number> = {};
  for (const [key, expression] of Object.entries(formula)) {
    const value = safeEvaluate(expression, variables);
    variables[key] = value;
    outputsJson[key] = value;
  }

  return {
    inputsJson: assumptions,
    outputsJson,
    investmentLow: variables.investment_low ?? variables.totalInvestment ?? 0,
    investmentHigh: variables.investment_high ?? variables.totalInvestment ?? 0,
    benefitLow: variables.benefit_low ?? variables.annualBenefit ?? 0,
    benefitHigh: variables.benefit_high ?? variables.annualBenefit ?? 0,
    paybackLowMonths: variables.payback_low_months ?? variables.paybackMonths ?? 0,
    paybackHighMonths: variables.payback_high_months ?? variables.paybackMonths ?? 0,
    currency,
    confidenceLevel: 0.7,
  };
}

/**
 * Lists all calculator templates for the picker UI, mapped from the raw DB row (untyped
 * JSON columns) into the domain-typed shape with a real `type` discriminator per field.
 */
export async function listCalculatorTemplates(): Promise<CalculatorTemplate[]> {
  const rows = await getAllCalculatorTemplates();
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    type: row.type,
    inputsSchema: row.inputsSchemaJson as CalculatorTemplate['inputsSchema'],
    formula: row.formulaJson as CalculatorTemplate['formula'],
    assumptions: row.assumptionsJson,
    outputSchema: row.outputSchemaJson as CalculatorTemplate['outputSchema'],
    version: row.version,
  }));
}

export const calculatorTemplateService = { runCalculator, listCalculatorTemplates };
