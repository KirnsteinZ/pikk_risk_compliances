-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_locked" BOOLEAN NOT NULL DEFAULT false,
    "failed_attempts" INTEGER NOT NULL DEFAULT 0,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "id" TEXT NOT NULL,
    "role_id" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "action" TEXT NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_company_roles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "role_id" TEXT NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_company_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "companies" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "company_type" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "approval_workflow_definitions" (
    "id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "org_type" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "approval_workflow_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "approval_workflow_stages" (
    "id" TEXT NOT NULL,
    "definition_id" TEXT NOT NULL,
    "stage_order" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "role_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,

    CONSTRAINT "approval_workflow_stages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "approval_workflow_instances" (
    "id" TEXT NOT NULL,
    "definition_id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "current_stage" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "approval_workflow_instances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "approval_actions" (
    "id" TEXT NOT NULL,
    "instance_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "stage" INTEGER NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "approval_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "approval_notification_templates" (
    "id" TEXT NOT NULL,
    "definition_id" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,

    CONSTRAINT "approval_notification_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "drafts" (
    "id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT,
    "user_id" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "drafts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "details" JSONB,
    "ip_address" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "data" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parameter_inheren" (
    "id" TEXT NOT NULL,
    "risk_type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "period" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parameter_inheren_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parameter_inheren_thresholds" (
    "id" TEXT NOT NULL,
    "parameter_inheren_id" TEXT NOT NULL,
    "sandi_code" TEXT NOT NULL,
    "sandi_name" TEXT NOT NULL,
    "min_value" DOUBLE PRECISION,
    "max_value" DOUBLE PRECISION,
    "guide_text" TEXT,
    "rating" INTEGER,
    "mapped_score" DOUBLE PRECISION,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "parameter_inheren_thresholds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parameter_kpmr" (
    "id" TEXT NOT NULL,
    "risk_type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "period" TEXT NOT NULL,
    "config" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parameter_kpmr_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parameter_matrix_profil_risiko" (
    "id" TEXT NOT NULL,
    "risk_type" TEXT NOT NULL,
    "inherent_weight" DOUBLE PRECISION NOT NULL,
    "kpmr_weight" DOUBLE PRECISION NOT NULL,
    "composite_weight" DOUBLE PRECISION,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parameter_matrix_profil_risiko_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "datasource_codes" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "risk_type" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'QUANTITATIVE',
    "aggregation_method" TEXT NOT NULL DEFAULT 'SUM',
    "petunjuk_pengisian" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "datasource_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sandi_acuan_pic_mapping" (
    "id" TEXT NOT NULL,
    "datasource_code_id" TEXT NOT NULL,
    "assignment_mode" TEXT NOT NULL,
    "company_type" TEXT,
    "company_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sandi_acuan_pic_mapping_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parameter_matrix_data_source" (
    "id" TEXT NOT NULL,
    "risk_type" TEXT NOT NULL,
    "sandi_code" TEXT NOT NULL,
    "sandi_name" TEXT NOT NULL,
    "bobot" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "parameter_matrix_data_source_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assessment_factor_definitions" (
    "id" TEXT NOT NULL,
    "risk_type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "resolution_type" TEXT NOT NULL,
    "direct_code" TEXT,
    "formula" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assessment_factor_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "worksheet_source_data" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "risk_type" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "worksheet_source_data_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "worksheet_inherent_values" (
    "id" TEXT NOT NULL,
    "worksheet_source_data_id" TEXT NOT NULL,
    "sandi_code" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'QUANTITATIVE',
    "value" DOUBLE PRECISION,
    "qualitative_rating" INTEGER,
    "petunjuk_pengisian" TEXT,
    "keterangan" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "worksheet_inherent_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "worksheet_kpmr_values" (
    "id" TEXT NOT NULL,
    "worksheet_source_data_id" TEXT NOT NULL,
    "sandi_code" TEXT NOT NULL,
    "rating" INTEGER,
    "petunjuk_pengisian" TEXT,
    "keterangan" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "worksheet_kpmr_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "worksheet_consolidated" (
    "id" TEXT NOT NULL,
    "risk_type" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "sandi_code" TEXT NOT NULL,
    "sandi_acuan" TEXT,
    "data" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "worksheet_consolidated_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "worksheet_risk_profile" (
    "id" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "worksheet_risk_profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "worksheet_risk_profile_scores" (
    "id" TEXT NOT NULL,
    "worksheet_risk_profile_id" TEXT NOT NULL,
    "risk_type" TEXT NOT NULL,
    "company_id" TEXT,
    "company_name" TEXT,
    "inherent_score" DOUBLE PRECISION,
    "inherent_rating" INTEGER,
    "kpmr_score" DOUBLE PRECISION,
    "kpmr_rating" INTEGER,
    "composite_score" DOUBLE PRECISION,
    "composite_rating" INTEGER,
    "final_rating" INTEGER,
    "pic_status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',

    CONSTRAINT "worksheet_risk_profile_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "worksheet_risk_profile_adjustments" (
    "id" TEXT NOT NULL,
    "worksheet_risk_profile_id" TEXT NOT NULL,
    "risk_type" TEXT NOT NULL,
    "company_id" TEXT,
    "dimension" TEXT NOT NULL,
    "original_value" DOUBLE PRECISION NOT NULL,
    "adjusted_value" DOUBLE PRECISION NOT NULL,
    "reason" TEXT,
    "adjusted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "worksheet_risk_profile_adjustments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports_profil_risiko" (
    "id" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "source_worksheet_risk_profile_id" TEXT,
    "data" JSONB NOT NULL,
    "generated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reports_profil_risiko_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_adjustments" (
    "id" TEXT NOT NULL,
    "report_id" TEXT NOT NULL,
    "risk_type" TEXT NOT NULL,
    "dimension" TEXT NOT NULL,
    "original_value" DOUBLE PRECISION NOT NULL,
    "adjusted_value" DOUBLE PRECISION NOT NULL,
    "reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_adjustments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "db_telemetry_metrics" (
    "id" TEXT NOT NULL,
    "metric" TEXT NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "db_telemetry_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "request_traces" (
    "id" TEXT NOT NULL,
    "trace_id" TEXT NOT NULL,
    "span_id" TEXT NOT NULL,
    "parent_id" TEXT,
    "operation" TEXT NOT NULL,
    "duration" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "request_traces_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "middleware_logs" (
    "id" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "status_code" INTEGER NOT NULL,
    "duration" INTEGER NOT NULL,
    "user_id" TEXT,
    "request_body" JSONB,
    "response_body" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "middleware_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "roles_code_key" ON "roles"("code");

-- CreateIndex
CREATE UNIQUE INDEX "role_permissions_role_id_resource_action_key" ON "role_permissions"("role_id", "resource", "action");

-- CreateIndex
CREATE UNIQUE INDEX "user_company_roles_user_id_company_id_role_id_key" ON "user_company_roles"("user_id", "company_id", "role_id");

-- CreateIndex
CREATE UNIQUE INDEX "companies_code_key" ON "companies"("code");

-- CreateIndex
CREATE UNIQUE INDEX "approval_workflow_definitions_entity_type_org_type_key" ON "approval_workflow_definitions"("entity_type", "org_type");

-- CreateIndex
CREATE UNIQUE INDEX "approval_workflow_stages_definition_id_stage_order_key" ON "approval_workflow_stages"("definition_id", "stage_order");

-- CreateIndex
CREATE UNIQUE INDEX "datasource_codes_code_key" ON "datasource_codes"("code");

-- CreateIndex
CREATE UNIQUE INDEX "worksheet_source_data_company_id_risk_type_period_key" ON "worksheet_source_data"("company_id", "risk_type", "period");

-- CreateIndex
CREATE UNIQUE INDEX "worksheet_consolidated_risk_type_period_sandi_code_key" ON "worksheet_consolidated"("risk_type", "period", "sandi_code");

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_company_roles" ADD CONSTRAINT "user_company_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_company_roles" ADD CONSTRAINT "user_company_roles_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_company_roles" ADD CONSTRAINT "user_company_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approval_workflow_stages" ADD CONSTRAINT "approval_workflow_stages_definition_id_fkey" FOREIGN KEY ("definition_id") REFERENCES "approval_workflow_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approval_workflow_stages" ADD CONSTRAINT "approval_workflow_stages_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approval_workflow_instances" ADD CONSTRAINT "approval_workflow_instances_definition_id_fkey" FOREIGN KEY ("definition_id") REFERENCES "approval_workflow_definitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approval_actions" ADD CONSTRAINT "approval_actions_instance_id_fkey" FOREIGN KEY ("instance_id") REFERENCES "approval_workflow_instances"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approval_actions" ADD CONSTRAINT "approval_actions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approval_notification_templates" ADD CONSTRAINT "approval_notification_templates_definition_id_fkey" FOREIGN KEY ("definition_id") REFERENCES "approval_workflow_definitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drafts" ADD CONSTRAINT "drafts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parameter_inheren_thresholds" ADD CONSTRAINT "parameter_inheren_thresholds_parameter_inheren_id_fkey" FOREIGN KEY ("parameter_inheren_id") REFERENCES "parameter_inheren"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sandi_acuan_pic_mapping" ADD CONSTRAINT "sandi_acuan_pic_mapping_datasource_code_id_fkey" FOREIGN KEY ("datasource_code_id") REFERENCES "datasource_codes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sandi_acuan_pic_mapping" ADD CONSTRAINT "sandi_acuan_pic_mapping_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worksheet_source_data" ADD CONSTRAINT "worksheet_source_data_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worksheet_inherent_values" ADD CONSTRAINT "worksheet_inherent_values_worksheet_source_data_id_fkey" FOREIGN KEY ("worksheet_source_data_id") REFERENCES "worksheet_source_data"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worksheet_kpmr_values" ADD CONSTRAINT "worksheet_kpmr_values_worksheet_source_data_id_fkey" FOREIGN KEY ("worksheet_source_data_id") REFERENCES "worksheet_source_data"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worksheet_risk_profile_scores" ADD CONSTRAINT "worksheet_risk_profile_scores_worksheet_risk_profile_id_fkey" FOREIGN KEY ("worksheet_risk_profile_id") REFERENCES "worksheet_risk_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "worksheet_risk_profile_adjustments" ADD CONSTRAINT "worksheet_risk_profile_adjustments_worksheet_risk_profile__fkey" FOREIGN KEY ("worksheet_risk_profile_id") REFERENCES "worksheet_risk_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
