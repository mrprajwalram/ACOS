# AIDEA Data Model

## 1. Modeling principles

- Multi-tenant from day one.
- Every strategic artifact belongs to a client engagement.
- Every AI-generated output must be versioned.
- Every recommendation must support evidence references and assumptions.
- Expert approvals must be auditable.
- Templates must be versioned separately from engagement data.

## 2. Core entities

## 2.1 Tenant

Represents Happiest Minds internal tenant or future deployment boundary.

Fields:
- `id`
- `name`
- `status`
- `created_at`
- `updated_at`

Relationships:
- has many users
- has many clients

## 2.2 User

Fields:
- `id`
- `tenant_id`
- `name`
- `email`
- `role`
- `status`
- `external_identity_id`
- `created_at`
- `updated_at`

Roles:
- `platform_admin`
- `consultant`
- `reviewer`
- `engagement_manager`
- `client_admin`
- `client_stakeholder`
- `viewer`

## 2.3 Client

Fields:
- `id`
- `tenant_id`
- `name`
- `industry`
- `segment`
- `company_size`
- `region`
- `status`
- `created_at`
- `updated_at`

## 2.4 Engagement

Fields:
- `id`
- `client_id`
- `name`
- `engagement_type`
- `scope`
- `objectives_json`
- `status`
- `current_phase`
- `start_date`
- `target_completion_date`
- `created_by`
- `created_at`
- `updated_at`

Statuses:
- `draft`
- `active`
- `assessment_in_progress`
- `analysis_in_progress`
- `review_in_progress`
- `approved`
- `closed`
- `archived`

## 2.5 Stakeholder

Fields:
- `id`
- `engagement_id`
- `user_id`
- `name`
- `email`
- `persona`
- `function`
- `seniority`
- `assessment_required`
- `status`

## 2.6 AssessmentTemplate

Fields:
- `id`
- `name`
- `industry`
- `version`
- `status`
- `description`
- `created_by`
- `created_at`
- `updated_at`

## 2.7 Question

Fields:
- `id`
- `assessment_template_id`
- `dimension_id`
- `persona`
- `question_text`
- `question_type`
- `options_json`
- `weight`
- `guidance_text`
- `evidence_required`
- `display_order`

Question types:
- `likert_1_5`
- `single_select`
- `multi_select`
- `numeric`
- `free_text`
- `evidence_upload`

## 2.8 AssessmentRun

Fields:
- `id`
- `engagement_id`
- `assessment_template_id`
- `status`
- `launched_at`
- `completed_at`
- `created_by`

## 2.9 AssessmentResponse

Fields:
- `id`
- `assessment_run_id`
- `stakeholder_id`
- `question_id`
- `raw_response_json`
- `normalized_score`
- `comment`
- `evidence_refs_json`
- `submitted_at`

## 2.10 MaturityDimension

Fields:
- `id`
- `name`
- `description`
- `parent_dimension_id`
- `weight`
- `display_order`

Suggested dimensions:
- AI adoption maturity
- Engineering productivity maturity
- Intelligent operations maturity
- Platformization readiness
- Commercial model evolution
- Business model resilience
- Data and knowledge readiness
- Security and governance maturity
- Operating model maturity

## 2.11 MaturityScore

Fields:
- `id`
- `engagement_id`
- `assessment_run_id`
- `overall_score`
- `maturity_band`
- `dimension_scores_json`
- `persona_scores_json`
- `benchmark_comparison_json`
- `calculated_at`
- `calculation_version`

## 2.12 Framework

Fields:
- `id`
- `name`
- `description`
- `x_axis_name`
- `y_axis_name`
- `quadrant_rules_json`
- `version`
- `status`

## 2.13 FrameworkResult

Fields:
- `id`
- `engagement_id`
- `framework_id`
- `x_score`
- `y_score`
- `quadrant`
- `interpretation`
- `evidence_refs_json`
- `created_at`

## 2.14 WorkshopInput

Fields:
- `id`
- `engagement_id`
- `title`
- `input_type`
- `content`
- `uploaded_file_id`
- `captured_by`
- `captured_at`

## 2.15 PainPoint

Fields:
- `id`
- `engagement_id`
- `title`
- `description`
- `business_function`
- `severity`
- `evidence_refs_json`
- `source`

## 2.16 UseCase

Fields:
- `id`
- `engagement_id`
- `title`
- `description`
- `business_function`
- `ai_pattern`
- `value_driver`
- `complexity`
- `data_requirements_json`
- `recommended_enablers_json`
- `status`
- `source`
- `created_at`

## 2.17 UseCaseScore

Fields:
- `id`
- `use_case_id`
- `business_value`
- `execution_complexity`
- `data_readiness`
- `time_to_value`
- `risk`
- `overall_priority_score`
- `priority_category`
- `rationale`

## 2.18 BusinessCase

Fields:
- `id`
- `engagement_id`
- `use_case_id`
- `investment_low`
- `investment_high`
- `benefit_low`
- `benefit_high`
- `currency`
- `payback_low_months`
- `payback_high_months`
- `assumptions_json`
- `narrative`
- `version`
- `status`

## 2.19 RiskAnalysis

Fields:
- `id`
- `engagement_id`
- `risk_summary`
- `value_at_risk_low`
- `value_at_risk_high`
- `currency`
- `risk_categories_json`
- `partial_transformation_risks_json`
- `version`
- `status`

## 2.20 SimulationScenario

Fields:
- `id`
- `engagement_id`
- `name`
- `selected_initiatives_json`
- `maturity_score_before`
- `maturity_score_after`
- `expected_outcomes_json`
- `operating_model_changes_json`
- `risks_reduced_json`
- `created_by`
- `created_at`

## 2.21 Blueprint

Fields:
- `id`
- `engagement_id`
- `name`
- `roadmap_json`
- `budget_low`
- `budget_high`
- `currency`
- `governance_model`
- `execution_pods_json`
- `recommended_enablers_json`
- `version`
- `status`

## 2.22 AiArtifact

Stores AI-generated outputs.

Fields:
- `id`
- `engagement_id`
- `agent_id`
- `artifact_type`
- `input_hash`
- `output_json`
- `narrative_markdown`
- `confidence_score`
- `evidence_refs_json`
- `assumptions_json`
- `version`
- `status`
- `created_at`

## 2.23 Review

Fields:
- `id`
- `engagement_id`
- `artifact_id`
- `reviewer_id`
- `status`
- `comments`
- `required_edits_json`
- `approved_at`
- `created_at`

## 2.24 Report

Fields:
- `id`
- `engagement_id`
- `report_type`
- `title`
- `sections_json`
- `export_url`
- `version`
- `status`
- `created_at`

## 2.25 AuditLog

Fields:
- `id`
- `tenant_id`
- `actor_user_id`
- `entity_type`
- `entity_id`
- `action`
- `before_json`
- `after_json`
- `ip_address`
- `request_id`
- `created_at`

## 3. Relationship summary

- Tenant → Users, Clients
- Client → Engagements
- Engagement → Stakeholders, AssessmentRuns, MaturityScores, WorkshopInputs, PainPoints, UseCases, BusinessCases, RiskAnalyses, SimulationScenarios, Blueprints, AiArtifacts, Reviews, Reports
- AssessmentTemplate → Questions
- AssessmentRun → AssessmentResponses
- UseCase → UseCaseScore, BusinessCase
- AiArtifact → Review
- Report → approved AiArtifacts

## 4. Index recommendations

- `tenant_id`
- `client_id`
- `engagement_id`
- `assessment_run_id`
- `stakeholder_id`
- `artifact_id`
- `agent_id`
- `status`
- `created_at`
