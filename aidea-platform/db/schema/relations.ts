import { relations } from 'drizzle-orm';
import { tenants, users, clients, engagements, stakeholders,
         assessmentRuns, assessmentResponses, assessmentDimensions, assessmentQuestions,
         maturityScores, frameworkResults, useCases, useCaseScores,
         businessCases, riskAnalyses, simulationScenarios, blueprints,
         aiArtifacts, reviews, reports, auditLogs } from './index';

export const tenantsRelations = relations(tenants, ({ many }) => ({
  users: many(users),
  clients: many(clients),
}));

export const clientsRelations = relations(clients, ({ one, many }) => ({
  tenant: one(tenants, { fields: [clients.tenantId], references: [tenants.id] }),
  engagements: many(engagements),
}));

export const engagementsRelations = relations(engagements, ({ one, many }) => ({
  client: one(clients, { fields: [engagements.clientId], references: [clients.id] }),
  stakeholders: many(stakeholders),
  assessmentRuns: many(assessmentRuns),
  maturityScores: many(maturityScores),
  frameworkResults: many(frameworkResults),
  useCases: many(useCases),
  businessCases: many(businessCases),
  riskAnalyses: many(riskAnalyses),
  simulationScenarios: many(simulationScenarios),
  blueprints: many(blueprints),
  aiArtifacts: many(aiArtifacts),
  reports: many(reports),
}));

export const useCasesRelations = relations(useCases, ({ one, many }) => ({
  engagement: one(engagements, { fields: [useCases.engagementId], references: [engagements.id] }),
  score: many(useCaseScores),
  businessCases: many(businessCases),
}));

export const aiArtifactsRelations = relations(aiArtifacts, ({ one, many }) => ({
  engagement: one(engagements, { fields: [aiArtifacts.engagementId], references: [engagements.id] }),
  reviews: many(reviews),
}));
