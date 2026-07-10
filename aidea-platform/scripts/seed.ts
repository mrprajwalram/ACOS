import { getDb } from '@/db/index';
import {
  assessmentTemplates, assessmentDimensions,
  maturityBands, frameworks, useCaseTemplates,
  calculatorTemplates, riskModels, valueChainMaps,
  assessmentQuestions,
} from '@/db/schema';

import dimensions from '@/data/seed/product40-dimensions.json';
import bands from '@/data/seed/maturity-bands.json';
import frameworkData from '@/data/seed/framework-library.json';
import useCaseData from '@/data/seed/use-case-library.json';
import calculatorData from '@/data/seed/calculator-templates.json';
import riskModelData from '@/data/seed/risk-models.json';
import valueChainData from '@/data/seed/value-chain-maps.json';
import questionBankData from '@/data/seed/question-bank.json';

async function seed() {
  const db = getDb();
  console.log('🌱 Starting seed...');

  // 1. Maturity bands
  console.log('Seeding maturity bands...');
  for (const band of bands) {
    await db.insert(maturityBands).values({
      id: band.id,
      name: band.name,
      minScore: band.minScore,
      maxScore: band.maxScore,
      description: band.description,
      recommendedNarrative: band.recommendedNarrative,
      version: band.version,
    }).onConflictDoNothing();
  }

  // 2. Default assessment template + dimensions
  console.log('Seeding assessment template...');
  const templateId = 'template_product40_v1';
  await db.insert(assessmentTemplates).values({
    id: templateId,
    name: 'Product 4.0 Maturity Assessment',
    version: '1.0.0',
    description: 'Standard Product 4.0 maturity assessment covering all 9 dimensions.',
    status: 'ACTIVE',
    createdBy: 'system',
  }).onConflictDoNothing();

  for (const dim of dimensions) {
    await db.insert(assessmentDimensions).values({
      id: dim.id,
      templateId,
      name: dim.name,
      description: dim.description,
      weight: dim.weight,
      displayOrder: dim.displayOrder,
    }).onConflictDoNothing();
  }

  // 3. Assessment questions from question bank
  console.log('Seeding assessment questions...');
  for (const dimQuestions of questionBankData) {
    for (const q of dimQuestions.questions) {
      await db.insert(assessmentQuestions).values({
        id: q.id,
        templateId,
        dimensionId: dimQuestions.dimensionId,
        questionText: q.text,
        questionType: q.type as 'LIKERT_1_5',
        weight: q.weight,
        guidanceText: q.guidanceText,
        displayOrder: q.displayOrder,
        evidenceRequired: false,
      }).onConflictDoNothing();
    }
  }

  // 4. Frameworks
  console.log('Seeding 2x2 frameworks...');
  for (const fw of frameworkData) {
    await db.insert(frameworks).values({
      id: fw.id,
      name: fw.name,
      description: fw.description,
      xAxisName: fw.xAxisName,
      yAxisName: fw.yAxisName,
      xAxisSourceMetric: fw.xAxisSourceMetric,
      yAxisSourceMetric: fw.yAxisSourceMetric,
      quadrantRulesJson: fw.quadrantRules,
      version: fw.version,
      status: 'ACTIVE',
    }).onConflictDoNothing();
  }

  // 5. Use case templates
  console.log('Seeding use case templates...');
  for (const uc of useCaseData) {
    await db.insert(useCaseTemplates).values({
      id: uc.id,
      title: uc.title,
      description: uc.description,
      industry: uc.industry,
      valueChainStage: uc.valueChainStage,
      businessFunction: uc.businessFunction,
      aiPattern: uc.aiPattern as 'COPILOT' | 'AGENT' | 'AUTOMATION' | 'ANALYTICS' | 'KNOWLEDGE_INTELLIGENCE' | 'SIMULATION',
      valueDriver: uc.valueDriver as 'REVENUE' | 'COST' | 'PRODUCTIVITY' | 'EXPERIENCE' | 'RISK' | 'SPEED',
      complexity: uc.complexity as 'LOW' | 'MEDIUM' | 'HIGH',
      dataRequirementsJson: uc.dataRequirements ?? [],
      recommendedEnablersJson: uc.recommendedEnablers ?? [],
      valueHypothesis: uc.valueHypothesis,
      version: '1.0.0',
    }).onConflictDoNothing();
  }

  // 6. Calculator templates
  console.log('Seeding calculator templates...');
  for (const ct of calculatorData) {
    await db.insert(calculatorTemplates).values({
      id: ct.id,
      name: ct.name,
      type: ct.type,
      inputsSchemaJson: ct.inputsSchema,
      formulaJson: ct.formula,
      assumptionsJson: ct.assumptions ?? [],
      outputSchemaJson: ct.outputSchema,
      version: '1.0.0',
    }).onConflictDoNothing();
  }

  // 7. Risk models
  console.log('Seeding risk models...');
  for (const rm of riskModelData) {
    await db.insert(riskModels).values({
      id: rm.id,
      name: rm.name,
      version: '1.0.0',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      riskFactorsJson: rm.riskFactors as any,
    }).onConflictDoNothing();
  }

  // 8. Value chain maps
  console.log('Seeding value chain maps...');
  for (const vc of valueChainData) {
    await db.insert(valueChainMaps).values({
      id: vc.id,
      industry: vc.industry,
      companyType: vc.companyType,
      version: '1.0.0',
      stagesJson: vc.stages,
    }).onConflictDoNothing();
  }

  console.log('✅ Seed complete.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
