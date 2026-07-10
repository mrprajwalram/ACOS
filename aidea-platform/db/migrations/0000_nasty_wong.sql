CREATE TYPE "public"."tenant_status" AS ENUM('ACTIVE', 'SUSPENDED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('PLATFORM_ADMIN', 'CONSULTANT', 'REVIEWER', 'ENGAGEMENT_MANAGER', 'CLIENT_ADMIN', 'CLIENT_STAKEHOLDER', 'VIEWER');--> statement-breakpoint
CREATE TYPE "public"."user_status" AS ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED');--> statement-breakpoint
CREATE TYPE "public"."client_status" AS ENUM('ACTIVE', 'INACTIVE', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."company_size" AS ENUM('STARTUP', 'SMB', 'MID_MARKET', 'ENTERPRISE', 'LARGE_ENTERPRISE');--> statement-breakpoint
CREATE TYPE "public"."industry" AS ENUM('ENTERPRISE_SOFTWARE', 'SAAS', 'PROFESSIONAL_SERVICES', 'PE_PORTFOLIO', 'GCC', 'FINANCIAL_SERVICES', 'HEALTHCARE', 'RETAIL', 'MANUFACTURING', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."engagement_phase" AS ENUM('INTAKE', 'ASSESSMENT', 'DIAGNOSIS', 'DISCOVERY', 'PRIORITIZATION', 'BUSINESS_CASE', 'RISK', 'SIMULATION', 'BLUEPRINT', 'REVIEW', 'REPORT');--> statement-breakpoint
CREATE TYPE "public"."engagement_status" AS ENUM('DRAFT', 'ACTIVE', 'ASSESSMENT_IN_PROGRESS', 'ANALYSIS_IN_PROGRESS', 'REVIEW_IN_PROGRESS', 'APPROVED', 'CLOSED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."engagement_type" AS ENUM('ASSESSMENT', 'ADVISORY', 'BLUEPRINT', 'FULL_ENGAGEMENT');--> statement-breakpoint
CREATE TYPE "public"."persona" AS ENUM('CEO', 'CTO', 'CIO', 'CPO', 'COO', 'CFO', 'CISO', 'VP_ENGINEERING', 'HEAD_SUPPORT', 'HEAD_CS', 'TRANSFORMATION_OFFICE', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."seniority" AS ENUM('C_SUITE', 'VP', 'DIRECTOR', 'MANAGER', 'INDIVIDUAL_CONTRIBUTOR');--> statement-breakpoint
CREATE TYPE "public"."stakeholder_status" AS ENUM('INVITED', 'ASSESSMENT_IN_PROGRESS', 'ASSESSMENT_SUBMITTED', 'ACTIVE');--> statement-breakpoint
CREATE TYPE "public"."question_type" AS ENUM('LIKERT_1_5', 'SINGLE_SELECT', 'MULTI_SELECT', 'NUMERIC', 'FREE_TEXT', 'EVIDENCE_UPLOAD');--> statement-breakpoint
CREATE TYPE "public"."template_status" AS ENUM('DRAFT', 'ACTIVE', 'DEPRECATED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."assessment_run_status" AS ENUM('CREATED', 'IN_PROGRESS', 'SUBMITTED', 'SCORED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."framework_status" AS ENUM('ACTIVE', 'DEPRECATED');--> statement-breakpoint
CREATE TYPE "public"."ai_pattern" AS ENUM('COPILOT', 'AGENT', 'AUTOMATION', 'ANALYTICS', 'KNOWLEDGE_INTELLIGENCE', 'SIMULATION');--> statement-breakpoint
CREATE TYPE "public"."complexity" AS ENUM('LOW', 'MEDIUM', 'HIGH');--> statement-breakpoint
CREATE TYPE "public"."priority_band" AS ENUM('QUICK_WIN', 'STRATEGIC_BET', 'FOUNDATION', 'DEFER');--> statement-breakpoint
CREATE TYPE "public"."use_case_status" AS ENUM('GENERATED', 'VALIDATED', 'REJECTED', 'IN_BLUEPRINT');--> statement-breakpoint
CREATE TYPE "public"."value_driver" AS ENUM('REVENUE', 'COST', 'PRODUCTIVITY', 'EXPERIENCE', 'RISK', 'SPEED');--> statement-breakpoint
CREATE TYPE "public"."business_case_status" AS ENUM('DRAFT', 'GENERATED', 'CONSULTANT_REVIEWED', 'APPROVED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."risk_analysis_status" AS ENUM('DRAFT', 'GENERATED', 'APPROVED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."blueprint_status" AS ENUM('DRAFT', 'GENERATED', 'IN_REVIEW', 'APPROVED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."horizon" AS ENUM('ZERO_TO_90_DAYS', 'THREE_TO_SIX_MONTHS', 'SIX_TO_TWELVE_MONTHS', 'TWELVE_TO_THIRTYSIX_MONTHS');--> statement-breakpoint
CREATE TYPE "public"."artifact_status" AS ENUM('GENERATED', 'NEEDS_MORE_EVIDENCE', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'SUPERSEDED');--> statement-breakpoint
CREATE TYPE "public"."artifact_type" AS ENUM('MATURITY_INTERPRETATION', 'WORKSHOP_SYNTHESIS', 'USE_CASE_PORTFOLIO', 'HOTSPOTS_WHITESPACES', 'PRIORITIZATION', 'BUSINESS_CASE', 'RISK_ANALYSIS', 'SIMULATION', 'BLUEPRINT', 'REPORT');--> statement-breakpoint
CREATE TYPE "public"."review_status" AS ENUM('PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'NEEDS_REVISION', 'REVISED');--> statement-breakpoint
CREATE TYPE "public"."report_status" AS ENUM('DRAFT', 'GENERATED', 'APPROVED', 'PUBLISHED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."report_type" AS ENUM('MATURITY', 'OPPORTUNITY', 'BLUEPRINT', 'EXECUTIVE', 'RISK');--> statement-breakpoint
CREATE TABLE "tenants" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"status" "tenant_status" DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"clerk_user_id" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"role" "user_role" DEFAULT 'VIEWER' NOT NULL,
	"status" "user_status" DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_clerk_user_id_unique" UNIQUE("clerk_user_id")
);
--> statement-breakpoint
CREATE TABLE "clients" (
	"id" text PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"name" text NOT NULL,
	"industry" "industry" NOT NULL,
	"segment" text,
	"company_size" "company_size",
	"region" text,
	"status" "client_status" DEFAULT 'ACTIVE' NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "engagements" (
	"id" text PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"client_id" text NOT NULL,
	"name" text NOT NULL,
	"engagement_type" "engagement_type" DEFAULT 'FULL_ENGAGEMENT' NOT NULL,
	"scope" text,
	"objectives_json" json DEFAULT '[]'::json NOT NULL,
	"status" "engagement_status" DEFAULT 'DRAFT' NOT NULL,
	"current_phase" "engagement_phase" DEFAULT 'INTAKE' NOT NULL,
	"start_date" timestamp with time zone,
	"target_completion_date" timestamp with time zone,
	"lead_consultant_id" text NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stakeholders" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"user_id" text,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"persona" "persona" NOT NULL,
	"function" text,
	"seniority" "seniority",
	"assessment_required" boolean DEFAULT true NOT NULL,
	"status" "stakeholder_status" DEFAULT 'INVITED' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assessment_dimensions" (
	"id" text PRIMARY KEY NOT NULL,
	"template_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"weight" real NOT NULL,
	"display_order" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assessment_questions" (
	"id" text PRIMARY KEY NOT NULL,
	"template_id" text NOT NULL,
	"dimension_id" text NOT NULL,
	"persona" text,
	"question_text" text NOT NULL,
	"question_type" "question_type" DEFAULT 'LIKERT_1_5' NOT NULL,
	"options_json" json,
	"weight" real DEFAULT 1 NOT NULL,
	"guidance_text" text,
	"evidence_required" boolean DEFAULT false NOT NULL,
	"display_order" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assessment_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"version" text DEFAULT '1.0.0' NOT NULL,
	"industry" text,
	"description" text,
	"status" "template_status" DEFAULT 'ACTIVE' NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assessment_responses" (
	"id" text PRIMARY KEY NOT NULL,
	"assessment_run_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"stakeholder_id" text NOT NULL,
	"question_id" text NOT NULL,
	"raw_response_json" json NOT NULL,
	"normalized_score" text,
	"comment" text,
	"evidence_refs_json" json DEFAULT '[]'::json NOT NULL,
	"submitted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assessment_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"assessment_template_id" text NOT NULL,
	"status" "assessment_run_status" DEFAULT 'CREATED' NOT NULL,
	"launched_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maturity_bands" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"min_score" real NOT NULL,
	"max_score" real NOT NULL,
	"description" text NOT NULL,
	"recommended_narrative" text,
	"version" text DEFAULT '1.0.0' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maturity_scores" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"assessment_run_id" text NOT NULL,
	"overall_score" real NOT NULL,
	"maturity_band" text NOT NULL,
	"dimension_scores_json" json NOT NULL,
	"persona_scores_json" json DEFAULT '{}'::json NOT NULL,
	"benchmark_comparison_json" json,
	"confidence_score" real NOT NULL,
	"calculation_version" text DEFAULT '1.0.0' NOT NULL,
	"calculated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "framework_results" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"framework_id" text NOT NULL,
	"x_score" real NOT NULL,
	"y_score" real NOT NULL,
	"quadrant" text NOT NULL,
	"interpretation" text NOT NULL,
	"evidence_refs_json" json DEFAULT '[]'::json NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "frameworks" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"x_axis_name" text NOT NULL,
	"y_axis_name" text NOT NULL,
	"x_axis_source_metric" text NOT NULL,
	"y_axis_source_metric" text NOT NULL,
	"quadrant_rules_json" json NOT NULL,
	"version" text DEFAULT '1.0.0' NOT NULL,
	"status" "framework_status" DEFAULT 'ACTIVE' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "use_case_scores" (
	"id" text PRIMARY KEY NOT NULL,
	"use_case_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"business_value" integer NOT NULL,
	"revenue_impact" integer NOT NULL,
	"cost_reduction" integer NOT NULL,
	"margin_improvement" integer NOT NULL,
	"customer_impact" integer NOT NULL,
	"strategic_importance" integer NOT NULL,
	"data_readiness" integer NOT NULL,
	"tech_readiness" integer NOT NULL,
	"execution_complexity" integer NOT NULL,
	"risk" integer NOT NULL,
	"time_to_value" integer NOT NULL,
	"weighted_score" real NOT NULL,
	"priority_band" "priority_band" NOT NULL,
	"rationale" text,
	"scored_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "use_case_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"industry" text NOT NULL,
	"value_chain_stage" text NOT NULL,
	"business_function" text NOT NULL,
	"ai_pattern" "ai_pattern" NOT NULL,
	"value_driver" "value_driver" NOT NULL,
	"complexity" "complexity" NOT NULL,
	"data_requirements_json" json DEFAULT '[]'::json NOT NULL,
	"recommended_enablers_json" json DEFAULT '[]'::json NOT NULL,
	"value_hypothesis" text,
	"version" text DEFAULT '1.0.0' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "use_cases" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"source_template_id" text,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"business_function" text NOT NULL,
	"value_chain_stage" text NOT NULL,
	"ai_pattern" "ai_pattern" NOT NULL,
	"value_driver" "value_driver" NOT NULL,
	"complexity" "complexity" NOT NULL,
	"pain_point" text,
	"expected_outcome" text,
	"data_requirements_json" json DEFAULT '[]'::json NOT NULL,
	"recommended_enablers_json" json DEFAULT '[]'::json NOT NULL,
	"evidence_refs_json" json DEFAULT '[]'::json NOT NULL,
	"status" "use_case_status" DEFAULT 'GENERATED' NOT NULL,
	"source" text DEFAULT 'AI_GENERATED' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "value_chain_maps" (
	"id" text PRIMARY KEY NOT NULL,
	"industry" text NOT NULL,
	"company_type" text NOT NULL,
	"version" text DEFAULT '1.0.0' NOT NULL,
	"stages_json" json NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "business_cases" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"use_case_id" text,
	"calculator_template_id" text,
	"inputs_json" json NOT NULL,
	"outputs_json" json NOT NULL,
	"assumptions_json" json DEFAULT '[]'::json NOT NULL,
	"investment_low" real,
	"investment_high" real,
	"benefit_low" real,
	"benefit_high" real,
	"currency" text DEFAULT 'USD' NOT NULL,
	"payback_low_months" real,
	"payback_high_months" real,
	"roi_range" text,
	"narrative" text,
	"confidence_level" real DEFAULT 0.7 NOT NULL,
	"status" "business_case_status" DEFAULT 'DRAFT' NOT NULL,
	"version" text DEFAULT '1' NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "calculator_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"inputs_schema_json" json NOT NULL,
	"formula_json" json NOT NULL,
	"assumptions_json" json DEFAULT '[]'::json NOT NULL,
	"output_schema_json" json NOT NULL,
	"version" text DEFAULT '1.0.0' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "risk_analyses" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"risk_model_id" text,
	"risk_summary" text,
	"value_at_risk_low" real,
	"value_at_risk_high" real,
	"currency" text DEFAULT 'USD' NOT NULL,
	"risk_score" real,
	"risk_categories_json" json DEFAULT '[]'::json NOT NULL,
	"partial_transformation_risks_json" json DEFAULT '[]'::json NOT NULL,
	"status" "risk_analysis_status" DEFAULT 'DRAFT' NOT NULL,
	"version" text DEFAULT '1' NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "risk_models" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"version" text DEFAULT '1.0.0' NOT NULL,
	"risk_factors_json" json NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "blueprints" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"title" text NOT NULL,
	"executive_summary" text,
	"roadmap_json" json DEFAULT '[]'::json NOT NULL,
	"budget_json" json,
	"governance_json" json,
	"kpis_json" json DEFAULT '[]'::json NOT NULL,
	"recommended_enablers_json" json DEFAULT '[]'::json NOT NULL,
	"status" "blueprint_status" DEFAULT 'DRAFT' NOT NULL,
	"version" text DEFAULT '1' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "roadmap_items" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"horizon" "horizon" NOT NULL,
	"related_use_case_ids_json" json DEFAULT '[]'::json NOT NULL,
	"estimated_budget_low" real,
	"estimated_budget_high" real,
	"currency" text DEFAULT 'USD' NOT NULL,
	"expected_benefits_json" json DEFAULT '[]'::json NOT NULL,
	"maturity_impact_json" json,
	"dependencies_json" json DEFAULT '[]'::json NOT NULL,
	"recommended_enablers_json" json DEFAULT '[]'::json NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "simulation_scenarios" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"name" text NOT NULL,
	"selected_initiatives_json" json DEFAULT '[]'::json NOT NULL,
	"maturity_score_before" real NOT NULL,
	"maturity_score_after" real NOT NULL,
	"expected_outcomes_json" json DEFAULT '[]'::json NOT NULL,
	"operating_model_changes_json" json DEFAULT '[]'::json NOT NULL,
	"risks_reduced_json" json DEFAULT '[]'::json NOT NULL,
	"cost_benefit_summary_json" json,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_artifacts" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"agent_id" text NOT NULL,
	"artifact_type" "artifact_type" NOT NULL,
	"input_hash" text NOT NULL,
	"output_json" json NOT NULL,
	"narrative_markdown" text,
	"confidence_score" real NOT NULL,
	"evidence_refs_json" json DEFAULT '[]'::json NOT NULL,
	"assumptions_json" json DEFAULT '[]'::json NOT NULL,
	"status" "artifact_status" DEFAULT 'GENERATED' NOT NULL,
	"version" text DEFAULT '1' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pain_points" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"business_function" text,
	"severity" text DEFAULT 'medium' NOT NULL,
	"evidence_refs_json" json DEFAULT '[]'::json NOT NULL,
	"source" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workshop_inputs" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"title" text NOT NULL,
	"input_type" text NOT NULL,
	"content" text,
	"uploaded_file_id" text,
	"captured_by" text NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"artifact_id" text NOT NULL,
	"reviewer_id" text NOT NULL,
	"status" "review_status" DEFAULT 'PENDING' NOT NULL,
	"comments" text,
	"required_edits_json" json DEFAULT '[]'::json NOT NULL,
	"approved_sections_json" json DEFAULT '[]'::json NOT NULL,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" text PRIMARY KEY NOT NULL,
	"engagement_id" text NOT NULL,
	"tenant_id" text NOT NULL,
	"report_type" "report_type" NOT NULL,
	"title" text NOT NULL,
	"sections_json" json DEFAULT '[]'::json NOT NULL,
	"export_url" text,
	"status" "report_status" DEFAULT 'DRAFT' NOT NULL,
	"version" text DEFAULT '1' NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"actor_user_id" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"action" text NOT NULL,
	"before_json" json,
	"after_json" json,
	"ip_address" text,
	"request_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clients" ADD CONSTRAINT "clients_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "engagements" ADD CONSTRAINT "engagements_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stakeholders" ADD CONSTRAINT "stakeholders_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_dimensions" ADD CONSTRAINT "assessment_dimensions_template_id_assessment_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."assessment_templates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_questions" ADD CONSTRAINT "assessment_questions_template_id_assessment_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."assessment_templates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_questions" ADD CONSTRAINT "assessment_questions_dimension_id_assessment_dimensions_id_fk" FOREIGN KEY ("dimension_id") REFERENCES "public"."assessment_dimensions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_responses" ADD CONSTRAINT "assessment_responses_assessment_run_id_assessment_runs_id_fk" FOREIGN KEY ("assessment_run_id") REFERENCES "public"."assessment_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_runs" ADD CONSTRAINT "assessment_runs_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_runs" ADD CONSTRAINT "assessment_runs_assessment_template_id_assessment_templates_id_fk" FOREIGN KEY ("assessment_template_id") REFERENCES "public"."assessment_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maturity_scores" ADD CONSTRAINT "maturity_scores_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "maturity_scores" ADD CONSTRAINT "maturity_scores_assessment_run_id_assessment_runs_id_fk" FOREIGN KEY ("assessment_run_id") REFERENCES "public"."assessment_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "framework_results" ADD CONSTRAINT "framework_results_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "framework_results" ADD CONSTRAINT "framework_results_framework_id_frameworks_id_fk" FOREIGN KEY ("framework_id") REFERENCES "public"."frameworks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "use_case_scores" ADD CONSTRAINT "use_case_scores_use_case_id_use_cases_id_fk" FOREIGN KEY ("use_case_id") REFERENCES "public"."use_cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "use_cases" ADD CONSTRAINT "use_cases_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "use_cases" ADD CONSTRAINT "use_cases_source_template_id_use_case_templates_id_fk" FOREIGN KEY ("source_template_id") REFERENCES "public"."use_case_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_cases" ADD CONSTRAINT "business_cases_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_cases" ADD CONSTRAINT "business_cases_use_case_id_use_cases_id_fk" FOREIGN KEY ("use_case_id") REFERENCES "public"."use_cases"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "business_cases" ADD CONSTRAINT "business_cases_calculator_template_id_calculator_templates_id_fk" FOREIGN KEY ("calculator_template_id") REFERENCES "public"."calculator_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "risk_analyses" ADD CONSTRAINT "risk_analyses_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "risk_analyses" ADD CONSTRAINT "risk_analyses_risk_model_id_risk_models_id_fk" FOREIGN KEY ("risk_model_id") REFERENCES "public"."risk_models"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blueprints" ADD CONSTRAINT "blueprints_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap_items" ADD CONSTRAINT "roadmap_items_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simulation_scenarios" ADD CONSTRAINT "simulation_scenarios_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_artifacts" ADD CONSTRAINT "ai_artifacts_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pain_points" ADD CONSTRAINT "pain_points_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workshop_inputs" ADD CONSTRAINT "workshop_inputs_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_artifact_id_ai_artifacts_id_fk" FOREIGN KEY ("artifact_id") REFERENCES "public"."ai_artifacts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_engagement_id_engagements_id_fk" FOREIGN KEY ("engagement_id") REFERENCES "public"."engagements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "users_tenant_role_idx" ON "users" USING btree ("tenant_id","role");--> statement-breakpoint
CREATE INDEX "users_clerk_id_idx" ON "users" USING btree ("clerk_user_id");--> statement-breakpoint
CREATE INDEX "clients_tenant_idx" ON "clients" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "clients_tenant_status_idx" ON "clients" USING btree ("tenant_id","status");--> statement-breakpoint
CREATE INDEX "engagements_tenant_status_idx" ON "engagements" USING btree ("tenant_id","status");--> statement-breakpoint
CREATE INDEX "engagements_client_idx" ON "engagements" USING btree ("client_id");--> statement-breakpoint
CREATE INDEX "engagements_lead_idx" ON "engagements" USING btree ("lead_consultant_id");--> statement-breakpoint
CREATE INDEX "stakeholders_engagement_idx" ON "stakeholders" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "stakeholders_tenant_idx" ON "stakeholders" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "dimensions_template_idx" ON "assessment_dimensions" USING btree ("template_id");--> statement-breakpoint
CREATE INDEX "questions_template_dimension_idx" ON "assessment_questions" USING btree ("template_id","dimension_id");--> statement-breakpoint
CREATE INDEX "questions_persona_idx" ON "assessment_questions" USING btree ("persona");--> statement-breakpoint
CREATE INDEX "templates_status_idx" ON "assessment_templates" USING btree ("status");--> statement-breakpoint
CREATE INDEX "responses_run_stakeholder_idx" ON "assessment_responses" USING btree ("assessment_run_id","stakeholder_id");--> statement-breakpoint
CREATE INDEX "responses_tenant_idx" ON "assessment_responses" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "runs_engagement_idx" ON "assessment_runs" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "runs_tenant_status_idx" ON "assessment_runs" USING btree ("tenant_id","status");--> statement-breakpoint
CREATE INDEX "maturity_scores_engagement_idx" ON "maturity_scores" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "maturity_scores_tenant_idx" ON "maturity_scores" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "framework_results_engagement_idx" ON "framework_results" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "use_case_scores_use_case_idx" ON "use_case_scores" USING btree ("use_case_id");--> statement-breakpoint
CREATE INDEX "use_cases_engagement_idx" ON "use_cases" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "use_cases_tenant_status_idx" ON "use_cases" USING btree ("tenant_id","status");--> statement-breakpoint
CREATE INDEX "business_cases_engagement_idx" ON "business_cases" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "business_cases_tenant_idx" ON "business_cases" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "risk_analyses_engagement_idx" ON "risk_analyses" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "blueprints_engagement_idx" ON "blueprints" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "blueprints_tenant_status_idx" ON "blueprints" USING btree ("tenant_id","status");--> statement-breakpoint
CREATE INDEX "roadmap_items_engagement_idx" ON "roadmap_items" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "simulation_scenarios_engagement_idx" ON "simulation_scenarios" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "ai_artifacts_engagement_type_idx" ON "ai_artifacts" USING btree ("engagement_id","artifact_type");--> statement-breakpoint
CREATE INDEX "ai_artifacts_tenant_status_idx" ON "ai_artifacts" USING btree ("tenant_id","status");--> statement-breakpoint
CREATE INDEX "ai_artifacts_agent_idx" ON "ai_artifacts" USING btree ("agent_id");--> statement-breakpoint
CREATE INDEX "pain_points_engagement_idx" ON "pain_points" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "workshop_inputs_engagement_idx" ON "workshop_inputs" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "reviews_engagement_idx" ON "reviews" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "reviews_reviewer_status_idx" ON "reviews" USING btree ("reviewer_id","status");--> statement-breakpoint
CREATE INDEX "reviews_artifact_idx" ON "reviews" USING btree ("artifact_id");--> statement-breakpoint
CREATE INDEX "reports_engagement_idx" ON "reports" USING btree ("engagement_id");--> statement-breakpoint
CREATE INDEX "reports_tenant_status_idx" ON "reports" USING btree ("tenant_id","status");--> statement-breakpoint
CREATE INDEX "audit_logs_tenant_idx" ON "audit_logs" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "audit_logs_entity_idx" ON "audit_logs" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "audit_logs_actor_idx" ON "audit_logs" USING btree ("actor_user_id");--> statement-breakpoint
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs" USING btree ("created_at");