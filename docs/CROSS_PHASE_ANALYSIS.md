# Cross-Phase Analysis: Phase 1 vs Phase 1b vs Phase 1c

> Detailed comparison of all changes across the three phases of FSIS (Financial Services Integrated System)

---

## 1. Approval Workflow

| Aspect | Phase 1 | Phase 1b | Phase 1c |
|---|---|---|---|
| **Architecture** | Code-driven state machine with hardcoded 3-stage pipeline (Maker -> Checker -> Approver) | **Fully DB-driven** -- stages, roles, transitions stored in `approval_workflow_definitions` + `approval_workflow_stages` tables. Zero code changes for workflow modifications. | No structural change. Inherits DB-driven design. |
| **Stage Variants** | Single uniform pipeline for all entities and user types | Configurable per entity type + organization type. LJK External = 2-stage (Maker -> Approver). Internal = 3-stage. Future RART = 4-stage (+ Komite). All via DB rows. | No change. |
| **Tables** | `approval_workflows` (hardcoded) | NEW: `approval_workflow_definitions`, `approval_workflow_stages`, `approval_workflow_instances`, `approval_actions`, `approval_notification_templates` | No new tables. |
| **Admin UI** | None -- developer must change code | NEW: `WorkflowDefinitionAdmin` -- CRUD interface for admins to create/modify/deactivate workflows | No change. |

---

## 2. Role & Permission

| Aspect | Phase 1 | Phase 1b | Phase 1c |
|---|---|---|---|
| **User-Company Model** | User has ONE role globally via `user_roles` table. LJK users could input data for ANY company. | **Multi-company model** -- `user_company_roles` table replaces `user_roles`. User can have different roles in different companies (e.g., Maker at Company A, Approver at Company B). | No structural change. |
| **Access Control** | Role-based only (RBAC) | Role-based + **Company-scoped** via `CompanyAccessGuard`. Data queries auto-scoped: `WHERE company_id IN (user's assigned companies)`. | Threshold view permissions extended: Checker/Approver can now see min/max threshold in **View mode** (REQ_002). Previously Maker-only during Edit. |
| **UI** | Simple role dropdown | NEW: `CompanySwitcher` dropdown in header. `UserCompanyRoleEditor` for assigning per-company roles. | No change. |
| **Tables** | `users`, `roles`, `role_permissions`, `user_roles` | `user_roles` replaced by `user_company_roles` (user_id, company_id, role_id, is_primary) | No new tables. |

---

## 3. Parameter Module

| Aspect | Phase 1 | Phase 1b | Phase 1c |
|---|---|---|---|
| **Sub-modules** | 3: Company, Inheren, KPMR | 4: + **Matrix Profil Risiko** (bobot weights for Inherent/KPMR/Composite per risk type) | 6: + **Sandi Acuan** (PIC assignment management) + **Matrix Data Source** (per-sandi bobot) |
| **Scoring Pipeline** | 2-step: ratio -> threshold range -> Score | No change | **3-step**: ratio -> threshold range -> **Rating (1-5)** -> Score. New `rating` and `mapped_score` columns on `parameter_inheren_thresholds`. |
| **Weight Management** | Hardcoded weights in code (50/50 split for Inherent/KPMR) | Dynamic weights via `parameter_matrix_profil_risiko` table with effective dates. Managed via UI with approval workflow. | + Per-sandi granular weights via `parameter_matrix_data_source` table. E.g., weight of "Gap" calculation within Risiko Stratejik. |
| **PIC Assignment** | Static, developer-managed | Static `datasource_codes.applicable_ljk` column | **Dynamic UI-managed** via `sandi_acuan_pic_mapping` table. 3 modes: All LJK, Company Type, Individual LJK. Replaces static mapping. |
| **Threshold Visibility** | Maker only (during Edit) | No change | **Checker + Approver** can view thresholds in View mode (REQ_002). |
| **New Tables** | `parameter_inheren`, `parameter_inheren_thresholds`, `parameter_kpmr` | `parameter_matrix_profil_risiko` | `sandi_acuan_pic_mapping`, `parameter_matrix_data_source`. Updated: `parameter_inheren_thresholds` (+rating, +mapped_score), `companies` (+company_type). |
| **New Components** | ThresholdEditor | -- | `PicAssignmentEditor` (radio button mode selector), `CompositeRowField` |

---

## 4. Worksheet Module -- Data Source

| Aspect | Phase 1 | Phase 1b | Phase 1c |
|---|---|---|---|
| **Input Pattern** | Simple value grid. Fields default to "0.00". | No change | **Composite row pattern**: each sandi row = Value (input) + Petunjuk Pengisian (read-only pre-filled) + Keterangan (optional textarea). Fields start **empty** -- no "0.00" default. Mandatory validation. |
| **Inherent Sub-types** | Single numeric input per sandi | No change | Split into **Kuantitatif** (numeric input) and **Kualitatif** (dropdown: 1-5 or 1-2 options). |
| **KPMR Input** | Numeric input | No change | **Dropdown rating 1-5** per sandi with Keterangan field. |
| **Upload/Download** | Not available | Not available | **NEW**: Upload Data Source via Excel (REQ_016). Download template per risk type (REQ_017). |
| **Delete Published** | Allowed | Allowed | **Disabled** for published entries (REQ_021) via `ActionDisableGuard`. |
| **Draft Button Label** | "Draft" | "Draft" | Renamed to **"Save as draft"** (REQ_020). |
| **New Components** | SteppedFormWizard, OriginalValueStore, OverrideValueStore | -- | `CompositeRowField`, `WorksheetSourceUpload`, `WorksheetSourceTemplateDownload`, `ActionDisableGuard`, `DraftDeleteConfirmation` |

---

## 5. Worksheet Module -- Consolidated

| Aspect | Phase 1 | Phase 1b | Phase 1c |
|---|---|---|---|
| **Aggregation Logic** | All kode sandi use SUM | **Per-kode-sandi configurable** (SUM or AVERAGE) via `datasource_codes` table. Insurance codes 300-304 use AVERAGE. | No change to aggregation logic. |
| **PIC Resolution** | Static, hardcoded list of LJK per risk | Static `datasource_codes.applicable_ljk` | **Dynamic** -- resolves PIC list from `sandi_acuan_pic_mapping` at consolidation time. Auto-includes new LJK when they publish Data Source (REQ_006). |
| **Columns Displayed** | Risk type, LJK values | No change | + **Sandi Acuan column** (REQ_005). Value cells show **Value + Keterangan** with line break. |
| **Excel Download** | Not available | Not available | **NEW**: Download Consolidated Inherent & KPMR as Excel (REQ_007). |
| **New Tables** | `worksheet_consolidated` | `datasource_codes` (kode sandi registry) | Updated: `worksheet_consolidated` (+sandi_acuan column, +keterangan display). |

---

## 6. Worksheet Module -- Risk Profile (LARGEST CHANGE)

| Aspect | Phase 1 | Phase 1b | Phase 1c |
|---|---|---|---|
| **Risk Generation** | User adds risks **one by one** manually | No change | **Batch auto-generation** of all 12 risks at once when creating a Worksheet Risk Profile (REQ_011). |
| **Risk Types** | 8 risk types (Kredit, Pasar, Likuiditas, Operasional, Hukum, Kepatuhan, Stratejik, Reputasi) | 10: + Risiko Imbal Hasil + Risiko Asuransi | **12**: + Risiko Investasi + Risiko Transaksi Intragroup |
| **PIC Validation** | All PIC LJK must have published Data Source before Risk Profile can be created | No change | **Removed** (REQ_010) -- partial data now allowed. PIC status shown via indicator instead. |
| **Draft Management** | Save as draft only. No delete. | No change | + **Delete Draft** capability (REQ_012). MLERM Maker only. |
| **Re-Calculate** | Not available. Once generated, values are final. | Not available | **NEW**: Re-calculate per individual risk or "Semua Risiko" for all 12 (REQ_013). Replaces previous values while preserving adjustments on other risks. Button: "+ Add New/Re-Calculate". |
| **Adjustment Scope** | 2 dimensions: Inherent Score/Rating + KPMR Score/Rating (per risk per LJK) | No change | **4 dimensions**: + Komposit Score/Rating (NEW, per risk per LJK) + Final Rating Profil Risiko LJK (NEW, one rating per LJK across all risks) (REQ_014). |
| **Display Pattern** | Single table showing calculated values | No change | **Dual tables**: Before Adjustment (raw calculated) + After Adjustment (with manual adjustments). `BeforeAfterMatrix` component. |
| **PIC Status** | No indicator | No indicator | **NEW**: `PicStatusIndicator` per risk -- Success (green, all PIC published) or In-progress (yellow, some missing). Clickable popup shows missing LJK list (REQ_015). |
| **Report Generation** | Manual trigger by Checker/Approver after all data approved | No change | **Auto-generated** on Worksheet Risk Profile publish (REQ_011 step 7). Report uses "After Adjustment" values. |
| **Lifecycle** | Create -> Fill -> Submit -> Approve -> Published | No change | Create -> **Auto-generate 12 risks** -> Adjust -> Save Draft -> (Delete Draft) -> (Re-Calculate) -> Submit -> Checker Review -> Approver Approve -> **Published -> Auto-generate Report** |
| **New Tables** | `reports_profil_risiko`, `report_adjustments` | -- | `worksheet_risk_profile` (restructured), `worksheet_risk_profile_scores` (NEW), `worksheet_risk_profile_adjustments` (NEW) |
| **New Services** | -- | -- | `RiskProfileGenerator`, `RiskProfileRecalculator`, `ScoreRatingAdjuster`, `PicStatusIndicator`, `BeforeAfterMatrix` |

---

## 7. Report Module

| Aspect | Phase 1 | Phase 1b | Phase 1c |
|---|---|---|---|
| **Trigger** | Manual "Generate Report" by Checker/Approver | No change | **Auto-generated** on Worksheet Risk Profile publish. Manual trigger kept as fallback. |
| **Score Formula** | `(Inherent * KPMR) / 2` -- hardcoded 50/50 split | Dynamic weights from `parameter_matrix_profil_risiko` table: `(I * W_i + K * W_k)` | + Per-sandi bobot from `parameter_matrix_data_source`. + 3-step scoring pipeline (ratio -> threshold -> Rating -> Score). |
| **Sandi Acuan Resolution** | Formula-based only (e.g., `(126/127)*999`) | **Dual mode**: DIRECT_KODE (new 300-304) + FORMULA (legacy) via `AssessmentFactorResolver` | No change to resolver. |
| **Rating Adjustments** | Done IN the Report via `RatingAdjustmentDialog` popup. Stored in `report_adjustments`. | No change | **Moved upstream** to Worksheet Risk Profile. Report shows final adjusted values as read-only. `RatingAdjustmentDialog` deprecated for new reports (kept for backward compatibility). |
| **Adjustment Dimensions** | 2: Inherent + KPMR | No change | **4**: Inherent + KPMR + Komposit (NEW) + Final Rating (NEW). All from upstream `worksheet_risk_profile_adjustments`. |
| **Display** | Single table with calculated values | No change | **Before/After Adjustment** tables reflecting 4-dimension adjustments from Worksheet Risk Profile. |

---

## 8. Form Engine (Core)

| Aspect | Phase 1 | Phase 1b | Phase 1c |
|---|---|---|---|
| **Field Types** | TEXT, NUMBER, DROPDOWN, TOGGLE, DATE, TEXTAREA | No change | + **COMPOSITE_ROW** -- structured row with Value + ReadOnly + Optional sub-fields. Two variants: QUANTITATIVE (numeric) and QUALITATIVE (dropdown). |
| **ThresholdEditor** | Score, min%, max%, guide text per row | No change | Extended: + **Rating column** (1-5) + **Score mapping** per threshold row. 3-step lookup. |
| **Components** | DynamicForm, FormStateManager, InlineEditableField, ThresholdEditor, ChangeLogPreview | No change | + `CompositeRowField` (NEW) |

---

## 9. CRUD Engine (Core)

| Aspect | Phase 1 | Phase 1b | Phase 1c |
|---|---|---|---|
| **Action Control** | All CRUD actions always available based on role | No change | + **Conditional action disable** via `ActionDisableGuard`. Published entities can have DELETE/EDIT disabled. Configured per entity via `DisabledActionRule[]` in `CrudConfig`. |

---

## 10. Draft Management (Core)

| Aspect | Phase 1 | Phase 1b | Phase 1c |
|---|---|---|---|
| **Capabilities** | Save as draft, continue draft | No change | + **Delete draft** with confirmation dialog (REQ_012). Role-restricted (e.g., MLERM Maker only for Risk Profile). |
| **Button Label** | "Draft" | "Draft" | **"Save as draft"** (REQ_020) |
| **Components** | DraftService, DraftAutoSave, DraftListView | No change | + `DraftDeleteConfirmation` (NEW). DraftListView adds Delete in three-dot menu. |

---

## 11. Infrastructure

| Aspect | Phase 1 | Phase 1b | Phase 1c |
|---|---|---|---|
| **Observability** | Activity Logger only | + **DB Telemetry** (query time, connections, slow queries), **Distributed Tracing** (OpenTelemetry), **Middleware Logging** (HTTP request/response) | No change. |
| **Branding** | "Web Integrasi Konglomerasi" | Renamed to **"Financial Services Integrated System (FSIS)"** | No change. |

---

## 12. Database Summary

### Phase 1 -- New Tables
| Table | Purpose |
|---|---|
| `users` | User accounts |
| `roles` | Role definitions |
| `role_permissions` | Permission matrix |
| `user_roles` | User-role assignment (replaced in Phase 1b) |
| `drafts` | Draft records |
| `activity_logs` | Audit log |
| `notifications` | In-app notifications |
| `sessions` | Active sessions |
| `companies` | LJK company master data |
| `parameter_inheren` | Inherent risk parameters |
| `parameter_inheren_thresholds` | Scoring guideline thresholds |
| `parameter_kpmr` | KPMR parameters |
| `worksheet_source_data` | Source data header |
| `worksheet_inherent_values` | Inherent data rows |
| `worksheet_kpmr_values` | KPMR data rows |
| `worksheet_original_values` | Immutable original values |
| `worksheet_override_values` | Override values |
| `worksheet_consolidated` | Consolidated view data |
| `reports_profil_risiko` | Generated risk profile reports |
| `report_adjustments` | Rating adjustments on reports |

### Phase 1b -- New Tables
| Table | Purpose |
|---|---|
| `user_company_roles` | Multi-company role mapping (replaces `user_roles`) |
| `approval_workflow_definitions` | DB-driven workflow definitions |
| `approval_workflow_stages` | DB-driven workflow stages |
| `approval_workflow_instances` | Workflow execution instances |
| `approval_notification_templates` | Per-workflow notification configs |
| `parameter_matrix_profil_risiko` | Weight values for report score calculations |
| `datasource_codes` | Kode sandi registry with aggregation method and PIC mapping |
| `assessment_factor_definitions` | Sandi acuan with resolution type (DIRECT_KODE/FORMULA) |
| `db_telemetry_metrics` | Database performance metrics |
| `request_traces` | Distributed tracing records |
| `middleware_logs` | HTTP request/response logs |

### Phase 1c -- New Tables
| Table | Purpose |
|---|---|
| `sandi_acuan_pic_mapping` | Dynamic PIC assignment per sandi acuan (ALL_LJK / COMPANY_TYPE / INDIVIDUAL_LJK) |
| `parameter_matrix_data_source` | Per-sandi bobot (weight) within a risk type |
| `worksheet_risk_profile_scores` | Per-risk scoring data (before/after adjustment for Inherent, KPMR, Komposit, Final Rating) |
| `worksheet_risk_profile_adjustments` | Score & Rating adjustments for all 4 dimensions |

### Phase 1c -- Updated Tables
| Table | Changes |
|---|---|
| `companies` | Added `company_type` column |
| `parameter_inheren_thresholds` | Added `rating` (1-5) and `mapped_score` columns |
| `worksheet_source_data` | Added `petunjuk_pengisian` and `keterangan` fields |
| `worksheet_inherent_values` | Split into quantitative/qualitative sub-types with `keterangan` |
| `worksheet_kpmr_values` | Dropdown rating 1-5 with `keterangan` |
| `worksheet_consolidated` | Added `sandi_acuan` column, value+keterangan display |
| `worksheet_risk_profile` | Restructured for batch generation, draft delete, re-calculate |
| `reports_profil_risiko` | Added `source_worksheet_risk_profile_id` |

---

## 13. Services & Components Summary

### Phase 1
| Component | Location |
|---|---|
| `ApprovalWorkflowEngine` | `core/approval-workflow/` |
| `CrudService` | `core/crud-engine/` |
| `DataTable` | `core/data-table/` |
| `DynamicForm` | `core/form-engine/` |
| `ThresholdEditor` | `core/form-engine/` |
| `ImportService` / `ExportService` | `core/import-export/` |
| `DraftService` | `core/draft-management/` |
| `ToastNotificationService` | `core/notification/` |
| `ConfirmationDialog` | `core/confirmation-dialog/` |
| `RoleService` / `PermissionGuard` | `core/role-permission/` |
| `SteppedFormWizard` | `features/worksheet/` |
| `OriginalValueStore` / `OverrideValueStore` | `features/worksheet/` |
| `CompositeScoreCalculator` | `features/report/` |
| `ReportExportService` | `features/report/` |
| `ActivityLogger` | `features/activity-log/` |

### Phase 1b -- New
| Component | Location |
|---|---|
| `WorkflowDefinitionAdmin` | `core/approval-workflow/` |
| `CompanyContextResolver` | `core/role-permission/` |
| `CompanyAccessGuard` | `core/role-permission/` |
| `CompanySwitcher` | `core/role-permission/` |
| `ConsolidationEngine` | `features/worksheet/` |
| `AssessmentFactorResolver` | `features/report/` |
| `UserCompanyRoleEditor` | `features/configuration/user-management/` |
| `WorkflowDefinitionPage` | `features/configuration/workflow-management/` |
| `DbTelemetryService` | `infrastructure/observability/` |
| `TracingService` | `infrastructure/observability/` |
| `TracingMiddleware` | `infrastructure/observability/` |
| `LoggingMiddleware` | `infrastructure/observability/` |

### Phase 1c -- New
| Component | Location |
|---|---|
| `ActionDisableGuard` | `core/crud-engine/` |
| `CompositeRowField` | `core/form-engine/` |
| `DraftDeleteConfirmation` | `core/draft-management/` |
| `PicAssignmentEditor` | `features/parameter/` |
| `RiskProfileGenerator` | `features/worksheet/` |
| `RiskProfileRecalculator` | `features/worksheet/` |
| `ScoreRatingAdjuster` | `features/worksheet/` |
| `PicStatusIndicator` | `features/worksheet/` |
| `BeforeAfterMatrix` | `features/worksheet/` |

---

## 14. Key Architectural Shifts

| Phase | Theme | Summary |
|---|---|---|
| **Phase 1** | **Foundation** | Hardcoded workflows, simple RBAC, single value grid, manual report trigger, 8 risk types |
| **Phase 1b** | **Flexibility** | DB-driven workflows (zero-code workflow changes), multi-company roles, dynamic weights, per-sandi aggregation (SUM/AVERAGE), observability infrastructure, 10 risk types |
| **Phase 1c** | **Completeness** | Composite UI patterns, batch risk generation, re-calculate, 4-dimension adjustments, dynamic PIC management via UI, auto-report generation, 12 risk types |
