export type CalculatorInputFieldType = 'number' | 'percentage' | 'currency' | 'enum';

export type CalculatorInputField = {
  type: CalculatorInputFieldType;
  label: string;
  required: boolean;
  default?: number | string;
  options?: string[];
  min?: number;
  max?: number;
};

export type CalculatorOutputField = {
  type: 'number' | 'currency' | 'percentage';
  label: string;
  format?: string;
};

export type CalculatorTemplate = {
  id: string;
  name: string;
  type: string;
  inputsSchema: Record<string, CalculatorInputField>;
  formula: Record<string, string>;
  assumptions: string[];
  outputSchema: Record<string, CalculatorOutputField>;
  version: string;
};

export type BusinessCaseStatus = 'DRAFT' | 'GENERATED' | 'CONSULTANT_REVIEWED' | 'APPROVED' | 'ARCHIVED';

export type BusinessCase = {
  id: string;
  engagementId: string;
  tenantId: string;
  useCaseId: string | null;
  calculatorTemplateId: string | null;
  inputsJson: Record<string, unknown>;
  outputsJson: Record<string, unknown>;
  assumptionsJson: string[];
  investmentLow: number | null;
  investmentHigh: number | null;
  benefitLow: number | null;
  benefitHigh: number | null;
  currency: string;
  paybackLowMonths: number | null;
  paybackHighMonths: number | null;
  roiRange: string | null;
  narrative: string | null;
  confidenceLevel: number;
  status: BusinessCaseStatus;
  version: string;
  generatedAt: Date;
  updatedAt: Date;
};
