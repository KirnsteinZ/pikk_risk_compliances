# Module Design Plan - Dashboard Konglomerasi Keuangan V2

## Table of Contents
1. [Overview](#1-overview)
2. [Key Design Principles](#2-key-design-principles)
3. [Module Architecture Diagram](#3-module-architecture-diagram)
4. [Core Modules (Shared/Reusable)](#4-core-modules-sharedreusable)
5. [Feature Modules (Domain-Specific)](#5-feature-modules-domain-specific)
6. [Module Dependency Map](#6-module-dependency-map)
7. [Database Entity Overview](#7-database-entity-overview)
8. [Future Phase Extensibility](#8-future-phase-extensibility)

---

## 1. Overview

This document defines the module design for the **Dashboard Konglomerasi Keuangan (KK)** web application, used by Bank Sinarmas (Entitas Utama) and its 13+ subsidiary financial institutions (LJK) to consolidate and report integrated risk profiles to OJK.

**Key design goal**: Every module should be **generic, configurable, and reusable** so that the same patterns serve Phase 1 (Profil Risiko Terintegrasi) and future phases (Phase 2: Intragroup & KPMM, Phase 3: Risk Appetite/Tolerance, Phase 4: Stress Testing & Bank Risk Profile) without rewriting.

---

## 2. Key Design Principles

| Principle | Description |
|---|---|
| **Entity-Agnostic Core** | Core modules (approval workflow, CRUD, import/export) accept entity type as configuration, not hardcode. |
| **Config-Driven** | Tab structures, form fields, table columns, filter options are driven by configuration/metadata, not baked into components. |
| **Role-Based Everything** | Every action, menu item, and UI element is governed by role permissions resolved at runtime. |
| **Event-Driven Communication** | Modules communicate via events/hooks (e.g., `onApprove`, `onReject`, `onSubmit`) to allow decoupled integration. |
| **Separation of Concerns** | Business logic lives in service layers; UI components are presentation-only; data access is isolated in repository layers. |

---

## 3. Module Architecture Diagram

```
+-------------------------------------------------------------------+
|                        APPLICATION SHELL                           |
|  (Layout, Sidebar, Header, Router, Global State)                   |
+-------------------------------------------------------------------+
        |               |               |               |
        v               v               v               v
+-------------+ +-------------+ +-------------+ +-------------+
|   AUTH       | | DASHBOARD   | | CONFIGURA-  | | ACTIVITY    |
|   MODULE     | | MODULE      | | TION MODULE | | LOG MODULE  |
+-------------+ +-------------+ +-------------+ +-------------+
        |               |               |               |
        v               v               v               v
+-------------------------------------------------------------------+
|                     FEATURE MODULES                                |
|  +------------------+ +------------------+ +-------------------+   |
|  | PARAMETER MODULE | | WORKSHEET MODULE | | REPORT MODULE     |   |
|  | (Company,Inheren,| | (Source Data,     | | (Profil Risiko    |   |
|  |  KPMR, [future]) | |  Consolidated,   | |  Terintegrasi,    |   |
|  |                  | |  Profil Risiko)  | |  [future reports])|   |
|  +------------------+ +------------------+ +-------------------+   |
+-------------------------------------------------------------------+
        |               |               |               |
        v               v               v               v
+-------------------------------------------------------------------+
|                      CORE MODULES (SHARED)                         |
|  +----------------+  +----------------+  +---------------------+   |
|  | APPROVAL       |  | CRUD           |  | IMPORT/EXPORT       |   |
|  | WORKFLOW       |  | ENGINE         |  | ENGINE              |   |
|  | MODULE         |  | MODULE         |  | MODULE              |   |
|  +----------------+  +----------------+  +---------------------+   |
|  +----------------+  +----------------+  +---------------------+   |
|  | NOTIFICATION   |  | DATA TABLE     |  | DRAFT MANAGEMENT    |   |
|  | MODULE         |  | MODULE         |  | MODULE              |   |
|  +----------------+  +----------------+  +---------------------+   |
|  +----------------+  +----------------+  +---------------------+   |
|  | ROLE &         |  | FORM           |  | CONFIRMATION        |   |
|  | PERMISSION     |  | ENGINE         |  | DIALOG MODULE       |   |
|  | MODULE         |  | MODULE         |  |                     |   |
|  +----------------+  +----------------+  +---------------------+   |
+-------------------------------------------------------------------+
        |
        v
+-------------------------------------------------------------------+
|                   INFRASTRUCTURE LAYER                              |
|  +------------+ +------------+ +------------+ +----------------+   |
|  | API Client | | State Mgmt | | Logging /  | | File Storage   |   |
|  | (HTTP)     | | (Store)    | | Audit      | | Service        |   |
|  +------------+ +------------+ +------------+ +----------------+   |
+-------------------------------------------------------------------+
```

---

## 4. Core Modules (Shared/Reusable)

### 4.1 Approval Workflow Module

**Purpose**: Implements the Maker -> Checker -> Approver lifecycle used by nearly every data entity in the system.

**Why reusable**: The exact same workflow applies to Parameter Company, Parameter Inheren, Parameter KPMR, Worksheet Source Data, and all future Phase 2-4 entities.

| Component | Responsibility |
|---|---|
| `ApprovalWorkflowEngine` (Service) | State machine that transitions entities through statuses: `DRAFT -> SUBMITTED -> CHECKED -> APPROVED` (or `REJECTED` at any gate). |
| `ApprovalStatusTracker` (Service) | Tracks who performed each action and when, stores audit trail per entity. |
| `ApprovalActionGuard` (Middleware/Hook) | Checks if the current user's role (Maker/Checker/Approver) is allowed to perform the requested action on the current entity status. |
| `EmailNotificationTrigger` (Service) | Fires email notifications on each status transition (submit, approve, reject). |

**Configuration interface**:
```
ApprovalWorkflowConfig {
  entityType: string           // e.g., "parameter_company", "worksheet_source"
  stages: ApprovalStage[]      // ordered list of stages
  notificationTemplates: Map<TransitionEvent, EmailTemplate>
  onTransition: (entity, fromStatus, toStatus, actor) => void  // hook
}

ApprovalStage {
  name: string                 // e.g., "checker_review"
  requiredRole: RoleType       // e.g., CHECKER
  allowedActions: Action[]     // e.g., [APPROVE, REJECT]
  nextStageOnApprove: string
  nextStageOnReject: string
}
```

**Reuse points**:
- Phase 2 (Intragroup, KPMM) -> plug in `entityType: "intragroup_txn"` with identical stage config.
- Phase 3 (RART) -> plug in with potentially custom stages (e.g., Komite approval as an extra stage).
- Phase 4 (Stress Testing) -> same workflow.

---

### 4.2 CRUD Engine Module

**Purpose**: Generic Create/Read/Update/Delete operations for any entity, coupled with the approval workflow.

| Component | Responsibility |
|---|---|
| `CrudService<T>` (Service) | Generic service accepting entity type `T`, providing `create()`, `read()`, `update()`, `delete()`, `list()`. |
| `EntityValidator<T>` (Service) | Validates entity fields before save, using a field-schema definition. |
| `SoftDeleteHandler` (Service) | Handles soft-delete with audit trail instead of hard delete. |

**Configuration interface**:
```
CrudConfig<T> {
  entityName: string
  fields: FieldDefinition[]        // schema for validation
  softDelete: boolean
  requiresApproval: boolean        // if true, create/update enters approval workflow
  approvalConfig?: ApprovalWorkflowConfig
}

FieldDefinition {
  name: string
  type: FieldType                  // TEXT, NUMBER, DROPDOWN, TOGGLE, DATE
  required: boolean
  validationRules: ValidationRule[]
  label: string
}
```

---

### 4.3 Data Table Module

**Purpose**: Reusable tabbed, sortable, searchable, filterable data table used on EVERY summary page.

| Component | Responsibility |
|---|---|
| `DataTable` (UI Component) | Renders a table with configurable columns, sorting, pagination. |
| `TabContainer` (UI Component) | Renders tabs (Published, Status Approval, Need Action, Draft) with badge counts. |
| `SearchBar` (UI Component) | Full-text search filtering on the table. |
| `StatusFilter` (UI Component) | Dropdown filter by entity status. |
| `ThreeDotActionMenu` (UI Component) | Context menu (3-dot button) with role-aware action items. |
| `EmptyStateView` (UI Component) | Shows empty state message when no records exist. |

**Configuration interface**:
```
DataTableConfig {
  columns: ColumnDefinition[]
  tabs: TabDefinition[]
  searchableFields: string[]
  defaultSort: { field: string, direction: 'asc' | 'desc' }
  pageSize: number                 // default 10
  actions: ActionMenuConfig[]      // per-tab action definitions
}

TabDefinition {
  key: string                      // e.g., "published", "status_approval", "need_action", "draft"
  label: string
  filterFn: (entity) => boolean
  visibleToRoles: RoleType[]
}

ActionMenuConfig {
  tabKey: string
  items: ActionMenuItem[]
}

ActionMenuItem {
  label: string                    // e.g., "View Detail", "Edit Parameter", "Delete Parameter"
  action: string                   // action identifier
  icon?: string
  visibleToRoles: RoleType[]
  condition?: (entity) => boolean  // e.g., only show "Revise" if status === REJECTED
}
```

**Reuse points**: This module is used identically for:
- Parameter Company summary (columns: Company Name, Address, Phone, Internal/External)
- Parameter Inheren summary (columns: Profil Risiko)
- Parameter KPMR summary (columns: Profil Risiko)
- Worksheet Source Data summary (columns: Profil Risiko, Month/Year)
- User Management summary (columns: Name, Role, Email, Company, Status)
- Role Management summary (columns: Role, Status)
- Activity Log summary (columns: Date, User, Role, Activity Type, Description, Status)
- Any future entity in Phase 2-4

---

### 4.4 Form Engine Module

**Purpose**: Dynamic, config-driven form rendering for Add New, Edit, and Revise operations.

| Component | Responsibility |
|---|---|
| `DynamicForm` (UI Component) | Renders a form based on field definitions (text, dropdown, toggle, textarea, number). |
| `FormStateManager` (Hook/Service) | Tracks dirty state, validation state, and enables save-as-draft. |
| `InlineEditableField` (UI Component) | Field that can switch between view mode and edit mode. |
| `ThresholdEditor` (UI Component) | Specialized sub-form for scoring guidelines (score, min%, max%, guide text) with "Add New Row" capability. Used by Parameter Inheren. |
| `ChangeLogPreview` (UI Component) | Shows before/after diff when revising (AC 5c - Preview log). |

**Configuration interface**:
```
FormConfig {
  entityType: string
  mode: 'create' | 'edit' | 'revise' | 'view'
  fields: FieldDefinition[]        // reuses same FieldDefinition from CRUD
  layout: FormLayout               // single-column, two-column, stepped
  allowDraft: boolean
  showChangeLog: boolean           // for revise mode
}
```

---

### 4.5 Import/Export Engine Module

**Purpose**: Reusable CSV/XLSX import and export with template download, used by Parameter Company, Parameter Inheren, Parameter KPMR, and Worksheet Source Data.

| Component | Responsibility |
|---|---|
| `ExportService` (Service) | Generates CSV/XLSX from entity data with configurable columns. |
| `ImportService` (Service) | Parses uploaded CSV/XLSX, validates against entity schema, returns parsed data or errors. |
| `TemplateGenerator` (Service) | Generates downloadable import template with correct headers and sample data. |
| `ImportExportDialog` (UI Component) | Pop-up dialog for import (file upload, template download, error display) and export (confirmation). |
| `FileValidator` (Service) | Validates file format, size, headers, data types before importing. |

**Configuration interface**:
```
ImportExportConfig {
  entityType: string
  exportColumns: ColumnMapping[]      // which fields to export and column labels
  importColumns: ColumnMapping[]      // which fields to import and expected headers
  templateFileName: string
  acceptedFormats: ('csv' | 'xlsx')[]
  maxFileSize: number
  validationRules: ImportValidationRule[]
}

ColumnMapping {
  entityField: string
  fileHeader: string
  required: boolean
  type: FieldType
}
```

**Reuse points**: Identical pattern for Company, Inheren, KPMR, Worksheet Source Data, and any future entity.

---

### 4.6 Notification Module

**Purpose**: Unified notification system for in-app toasts and email notifications.

| Component | Responsibility |
|---|---|
| `ToastNotificationService` (Service) | Shows success/error/info toast messages in the UI. |
| `EmailNotificationService` (Service) | Sends templated emails on workflow transitions. |
| `InAppNotificationService` (Service) | Manages the notification bell/icon on the dashboard header. |
| `NotificationTemplateRegistry` (Service) | Stores and resolves notification templates by event type. |

**Configuration interface**:
```
NotificationConfig {
  eventType: string                     // e.g., "approval_submitted", "parameter_rejected"
  channels: ('toast' | 'email' | 'in_app')[]
  toastConfig?: { type: 'success' | 'error' | 'info', duration: number }
  emailConfig?: { templateId: string, recipients: RecipientResolver }
  inAppConfig?: { title: string, body: string, link: string }
}
```

---

### 4.7 Confirmation Dialog Module

**Purpose**: Reusable confirmation pop-up dialogs used before every submit, save-as-draft, delete, import, and export action.

| Component | Responsibility |
|---|---|
| `ConfirmationDialog` (UI Component) | Generic modal with title, message, confirm/cancel buttons. |
| `DraftNameDialog` (UI Component) | Extension of ConfirmationDialog with a text input for naming drafts. |
| `DeleteConfirmationDialog` (UI Component) | Extension with warning styling and entity name display. |

**Configuration interface**:
```
ConfirmDialogConfig {
  title: string
  message: string
  confirmLabel: string             // e.g., "Continue", "Delete", "Export"
  cancelLabel: string
  variant: 'default' | 'warning' | 'danger'
  requireInput?: boolean           // for draft naming
  inputLabel?: string
  inputPlaceholder?: string
}
```

---

### 4.8 Draft Management Module

**Purpose**: Save-as-draft, continue-draft, and delete-draft functionality used across all entities.

| Component | Responsibility |
|---|---|
| `DraftService` (Service) | CRUD operations for draft records, linked to entity type and user. |
| `DraftAutoSave` (Hook) | Periodically auto-saves form state as a draft. |
| `DraftListView` (UI Component) | Uses DataTable module for the "Draft" tab with columns: Draft Name, Created Date, Last Modified. |

**Configuration interface**:
```
DraftConfig {
  entityType: string
  autoSaveInterval?: number        // ms, optional
  maxDraftsPerUser?: number
}
```

---

### 4.9 Role & Permission Module

**Purpose**: Central authority for role-based access control, used by every other module to determine visibility and allowed actions.

| Component | Responsibility |
|---|---|
| `RoleService` (Service) | Resolves current user's role(s) and permissions. |
| `PermissionGuard` (Middleware/Hook) | Protects routes and actions based on role permissions. |
| `RoleBasedRenderer` (UI Wrapper) | Conditionally renders child components based on role. |
| `UserRoleMatrix` (Config) | Defines which roles can access which menus, entities, and actions. |

**Role types from PRD**:
```
enum RoleType {
  MAKER       // Inputer - creates/edits/revises parameters and worksheets
  CHECKER     // Reviewer - verifies maker's submissions, can override values
  APPROVER    // Final approval, can reject back to maker
  ADMIN       // IT UM / IT Product Support - system parameter access only
}
```

**Permission matrix structure**:
```
PermissionMatrix {
  [roleType]: {
    menus: string[]                // accessible menu items
    entities: {
      [entityType]: {
        actions: Action[]          // CREATE, READ, UPDATE, DELETE, EXPORT, IMPORT, APPROVE, REJECT, REVISE
        tabs: string[]             // accessible tabs
      }
    }
  }
}
```

---

## 5. Feature Modules (Domain-Specific)

### 5.1 Auth Module

**Composes**: Role & Permission Module, Notification Module

| Component | Responsibility |
|---|---|
| `LoginPage` (Page) | NIK + password login form with validation (AC 1-5). |
| `AuthService` (Service) | Handles login, logout, session management, token refresh. |
| `SessionGuard` (Service) | Prevents multiple sessions (AC 5), auto-logout after 15 min inactivity (AC 2). |
| `AccountLockService` (Service) | Locks account after 3 failed attempts, reactivates after 15 min or admin action (AC 4). |
| `PasswordResetService` (Service) | Password reset flow. |

**Reuse notes**: SessionGuard and AccountLockService are standalone and reusable for any future authentication scenario.

---

### 5.2 Dashboard Module

**Composes**: Data Table Module, Role & Permission Module, Notification Module

| Component | Responsibility |
|---|---|
| `DashboardPage` (Page) | Main landing page after login, role-aware content. |
| `TaskOverview` (UI Component) | Scrollable list (up to 10 rows) of active tasks, need-action items, and waiting-approval items. |
| `ProfileWidget` (UI Component) | User profile display in top-right corner. |
| `NotificationBell` (UI Component) | Notification icon with count badge. |
| `SidebarNavigation` (UI Component) | Role-aware sidebar with menus: Parameter, Worksheet, Report, Configuration, Activity Log. |

---

### 5.3 Parameter Module

**Composes**: CRUD Engine, Approval Workflow, Data Table, Form Engine, Import/Export Engine, Draft Management, Notification, Confirmation Dialog

This module handles **Parameter Company**, **Parameter Inheren**, and **Parameter KPMR** as three instances of the same configurable architecture.

| Sub-Module | Entity-Specific Configuration |
|---|---|
| `ParameterCompany` | Fields: Company Name, Address, Phone Number, Internal/External toggle. |
| `ParameterInheren` | Fields: Profil Risiko with sub-fields (Type of Data, Tipe Scoring Guideline, Bobot Value, Threshold settings). Uses ThresholdEditor component. |
| `ParameterKPMR` | Fields: Profil Risiko with Bobot Value. |

Each sub-module is simply an **instance configuration**, not a separate codebase:

```
// Parameter Company instance
const companyConfig: ParameterModuleConfig = {
  entityType: "parameter_company",
  title: "Parameter Company",
  summaryColumns: [
    { field: "companyName", label: "Company Name", sortable: true },
    { field: "address", label: "Address", sortable: true },
    { field: "phoneNumber", label: "Phone Number", sortable: true },
    { field: "isInternal", label: "Internal/External", sortable: true },
  ],
  formFields: [
    { name: "companyName", type: "TEXT", required: true, label: "Company Name" },
    { name: "address", type: "TEXT", required: true, label: "Address" },
    { name: "phoneNumber", type: "TEXT", required: true, label: "Phone Number" },
    { name: "isInternal", type: "TOGGLE", required: true, label: "Internal/External" },
  ],
  importExport: {
    exportColumns: [...],
    importColumns: [...],
    templateFileName: "company_import_template",
    acceptedFormats: ["csv", "xlsx"],
  },
  approvalWorkflow: defaultMakerCheckerApproverConfig,
  tabs: ["published", "status_approval", "need_action", "draft"],
}

// Parameter Inheren instance
const inherenConfig: ParameterModuleConfig = {
  entityType: "parameter_inheren",
  title: "Parameter Inheren",
  summaryColumns: [
    { field: "profilRisiko", label: "Profil Risiko", sortable: true },
  ],
  formFields: [
    { name: "profilRisiko", type: "TEXT", required: true, label: "Profil Risiko" },
    { name: "typeOfData", type: "DROPDOWN", required: true, label: "Type of Data",
      options: ["Kuantitatif", "Kualitatif"] },
    { name: "tipeScoringGuideline", type: "TEXT", required: true, label: "Tipe Scoring Guideline" },
    { name: "bobotValue", type: "NUMBER", required: true, label: "Bobot Value" },
  ],
  customComponents: {
    thresholdEditor: true,       // enables the threshold/scoring guideline popup
  },
  importExport: { ... },
  approvalWorkflow: defaultMakerCheckerApproverConfig,
  tabs: ["published", "status_approval", "need_action", "draft"],
}

// Parameter KPMR instance - same structure, different fields
const kpmrConfig: ParameterModuleConfig = { ... }
```

**Pages provided by Parameter Module (auto-generated per config)**:
- Summary Page (with tabs: Published, Status Approval, Need Action, Draft)
- Detail View Page
- Add New / Edit / Revise Form Page
- All use shared DataTable, Form Engine, Approval Workflow

---

### 5.4 Worksheet Module

**Composes**: CRUD Engine, Approval Workflow, Data Table, Form Engine, Import/Export Engine, Draft Management, Notification, Confirmation Dialog

| Component | Responsibility |
|---|---|
| `WorksheetSourceData` (Sub-Module) | Input form for Inherent + KPMR data per risk type, month, and year. |
| `WorksheetConsolidated` (Sub-Module) | Read-only consolidated view (Inherent tab + KPMR tab). |
| `WorksheetProfilRisiko` (Sub-Module) | Combined view for risk profile data. |
| `SteppedFormWizard` (UI Component) | Multi-step form (Step 1: Select risk type/month/year -> Step 2: Fill Inherent -> Step 3: Fill KPMR -> Step 4: Confirm & Submit). |
| `OriginalValueStore` (Service) | Stores original (OG) values that cannot be edited once saved. |
| `OverrideValueStore` (Service) | Stores override values separately; override takes precedence over OG for reporting. |
| `DetailExpandCard` (UI Component) | Expandable card showing sub-category details. |

**Key data model concept**:
```
WorksheetSourceData {
  id: UUID
  riskType: string             // "Risiko Kredit", "Risiko Pasar", etc.
  month: number
  year: number
  inherentData: InherentDataRow[]
  kpmrData: KpmrDataRow[]
  originalTable: OriginalRecord[]   // immutable after first save
  overrideTable: OverrideRecord[]   // editable, takes precedence
  status: ApprovalStatus
  createdBy: UserId
  ...
}
```

**Tabs**: Published, Status Approval, Need Action, Draft (same DataTable + TabContainer from core).

---

### 5.5 Report Module

**Composes**: Data Table, Role & Permission, Notification, Confirmation Dialog

| Component | Responsibility |
|---|---|
| `ReportProfilRisikoTerintegrasi` (Page) | Overview and detail pages for the integrated risk profile report. |
| `ReportOverviewTable` (UI Component) | Summary table listing all report periods. |
| `ReportDetailView` (UI Component) | Detailed breakdown of a specific report with per-risk-type scoring. |
| `RatingAdjustmentDialog` (UI Component) | Pop-up to adjust the rating with confirmation. |
| `CompositeScoreCalculator` (Service) | Computes: Composite = (Inherent Score * KPMR Score) / 2. |
| `ReportExportService` (Service) | Generates final report in Excel/PDF format for OJK submission. |

**Future extension points**:
- Phase 2: Add `ReportKPMM` and `ReportIntragroup` as sibling instances.
- Phase 4: Add `ReportStressTesting` and `ReportProfilRisikoBank`.

---

### 5.6 Configuration Module

**Composes**: CRUD Engine, Data Table, Role & Permission, Notification

#### 5.6.1 User Management
| Component | Responsibility |
|---|---|
| `UserManagementPage` (Page) | Lists all users with Name, Role, Email, Company, Status. |
| `AddUserForm` (UI Component) | Form to create new user accounts. |
| `EditUserForm` (UI Component) | Form to modify user details and roles. |
| `UserStatusToggle` (Service) | Activate/deactivate user accounts. |

#### 5.6.2 Role Management
| Component | Responsibility |
|---|---|
| `RoleManagementPage` (Page) | Lists all roles with Role Name, Status. |
| `AddRolePage` (UI Component) | Form to define new roles with permission matrix. |
| `EditRolePage` (UI Component) | Modify existing role permissions. |
| `PermissionMatrixEditor` (UI Component) | Visual matrix editor for assigning permissions to roles. |

---

### 5.7 Activity Log Module

**Composes**: Data Table, Role & Permission

| Component | Responsibility |
|---|---|
| `ActivityLogPage` (Page) | Displays audit log with Date, User, Role, Activity Type, Description, Status. |
| `ActivityLogService` (Service) | Queries and filters activity logs. |
| `ActivityLogger` (Service - shared) | Used by ALL modules to record actions (login, submit, approve, reject, edit, delete, export, import). |

**Reuse**: `ActivityLogger` is injected into every service that performs a state-changing action. It writes to a centralized `activity_logs` table.

---

## 6. Module Dependency Map

```
Auth Module
  -> Role & Permission Module
  -> Notification Module
  -> Activity Log (ActivityLogger)

Dashboard Module
  -> Data Table Module
  -> Role & Permission Module
  -> Notification Module

Parameter Module (Company, Inheren, KPMR)
  -> CRUD Engine Module
  -> Approval Workflow Module
  -> Data Table Module
  -> Form Engine Module
  -> Import/Export Engine Module
  -> Draft Management Module
  -> Notification Module
  -> Confirmation Dialog Module
  -> Role & Permission Module
  -> Activity Log (ActivityLogger)

Worksheet Module (Source Data, Consolidated, Profil Risiko)
  -> CRUD Engine Module
  -> Approval Workflow Module
  -> Data Table Module
  -> Form Engine Module
  -> Import/Export Engine Module
  -> Draft Management Module
  -> Notification Module
  -> Confirmation Dialog Module
  -> Role & Permission Module
  -> Activity Log (ActivityLogger)

Report Module
  -> Data Table Module
  -> Notification Module
  -> Confirmation Dialog Module
  -> Role & Permission Module
  -> Activity Log (ActivityLogger)

Configuration Module (User Mgmt, Role Mgmt)
  -> CRUD Engine Module
  -> Data Table Module
  -> Form Engine Module
  -> Notification Module
  -> Role & Permission Module
  -> Activity Log (ActivityLogger)

Activity Log Module
  -> Data Table Module
  -> Role & Permission Module
```

---

## 7. Database Entity Overview

### Core Tables (shared infrastructure)

| Table | Purpose |
|---|---|
| `users` | User accounts (NIK, name, email, company_id, status) |
| `roles` | Role definitions (name, status) |
| `role_permissions` | Permission matrix (role_id, entity_type, action) |
| `user_roles` | Many-to-many user-role mapping |
| `approval_workflows` | Workflow instances (entity_type, entity_id, status, current_stage) |
| `approval_actions` | Audit trail per workflow (workflow_id, actor_id, action, timestamp, comments) |
| `drafts` | Draft records (entity_type, entity_id, user_id, name, data_json, created_at, updated_at) |
| `activity_logs` | Audit log (user_id, role, activity_type, entity_type, entity_id, description, status, timestamp) |
| `notifications` | In-app notifications (user_id, title, body, link, read, timestamp) |
| `sessions` | Active sessions for preventing multiple logins |

### Domain Tables (Phase 1)

| Table | Purpose |
|---|---|
| `companies` | LJK company master data (name, address, phone, is_internal) |
| `parameter_inheren` | Inherent risk parameters per risk profile |
| `parameter_inheren_thresholds` | Scoring guideline thresholds (score, min%, max%, guide) |
| `parameter_kpmr` | KPMR parameters per risk profile |
| `worksheet_source_data` | Source data header (risk_type, month, year, status) |
| `worksheet_inherent_values` | Inherent data rows per worksheet |
| `worksheet_kpmr_values` | KPMR data rows per worksheet |
| `worksheet_original_values` | Immutable original values |
| `worksheet_override_values` | Override values (overrides original when present) |
| `worksheet_consolidated` | Consolidated view data |
| `reports_profil_risiko` | Generated integrated risk profile reports |
| `report_adjustments` | Rating adjustments on reports |

### Future Domain Tables (Phases 2-4)

| Table | Purpose |
|---|---|
| `intragroup_transactions` | Phase 2: Intragroup transaction data |
| `kpmm_calculations` | Phase 2: KPMM minimum capital requirements |
| `risk_appetite_indicators` | Phase 3: RART parameters |
| `risk_tolerance_settings` | Phase 3: Risk tolerance bounds |
| `stress_test_scenarios` | Phase 4: Stress testing scenarios |
| `stress_test_results` | Phase 4: Stress testing results per LJK |
| `bank_risk_profile` | Phase 4: Bank-level risk profiles |

All future tables plug into the same `approval_workflows`, `drafts`, `activity_logs`, and `notifications` infrastructure.

---

## 8. Future Phase Extensibility

### How each future phase leverages existing modules:

| Phase | What's New | What's Reused As-Is |
|---|---|---|
| **Phase 2**: Intragroup Transactions & KPMM | New entity configs, KPMM calculation formulas | Approval Workflow, CRUD Engine, Data Table, Form Engine, Import/Export, Draft Mgmt, Notification, Activity Log |
| **Phase 3**: Risk Appetite & Tolerance (RART) | New entity configs, possibly extra approval stage (Komite), SK document upload | Approval Workflow (add extra stage via config), CRUD Engine, Data Table, Form Engine, Import/Export, Notification |
| **Phase 4**: Stress Testing & Bank Risk Profile | New entity configs, scenario management, complex calculation engine | Approval Workflow, CRUD Engine, Data Table, Form Engine, Import/Export, Report Module (add new report types), Notification |

### Steps to add a new entity type (e.g., Phase 2 - Intragroup Transactions):

1. Define the database migration for the new domain table.
2. Create a new entity config (`intragroupConfig: ParameterModuleConfig`) with columns, form fields, import/export mappings.
3. Register the config with the Parameter Module (or Worksheet Module depending on the entity).
4. Add a new sidebar menu item in the Role & Permission configuration.
5. Done. All core behavior (approval, tabs, search, filter, CRUD, import/export, drafts, notifications, activity logging) works automatically.

---

## Appendix: Suggested Directory Structure

```
src/
  core/                              # Core reusable modules
    approval-workflow/
      approval-workflow.service.ts
      approval-status-tracker.service.ts
      approval-action-guard.ts
      types.ts
    crud-engine/
      crud.service.ts
      entity-validator.service.ts
      soft-delete-handler.service.ts
      types.ts
    data-table/
      DataTable.tsx
      TabContainer.tsx
      SearchBar.tsx
      StatusFilter.tsx
      ThreeDotActionMenu.tsx
      EmptyStateView.tsx
      types.ts
    form-engine/
      DynamicForm.tsx
      FormStateManager.ts
      InlineEditableField.tsx
      ThresholdEditor.tsx
      ChangeLogPreview.tsx
      types.ts
    import-export/
      export.service.ts
      import.service.ts
      template-generator.service.ts
      ImportExportDialog.tsx
      file-validator.service.ts
      types.ts
    notification/
      toast-notification.service.ts
      email-notification.service.ts
      in-app-notification.service.ts
      template-registry.service.ts
      types.ts
    confirmation-dialog/
      ConfirmationDialog.tsx
      DraftNameDialog.tsx
      DeleteConfirmationDialog.tsx
      types.ts
    draft-management/
      draft.service.ts
      DraftListView.tsx
      types.ts
    role-permission/
      role.service.ts
      permission-guard.ts
      RoleBasedRenderer.tsx
      permission-matrix.config.ts
      types.ts

  features/                          # Feature/domain modules
    auth/
      LoginPage.tsx
      auth.service.ts
      session-guard.service.ts
      account-lock.service.ts
      password-reset.service.ts
    dashboard/
      DashboardPage.tsx
      TaskOverview.tsx
      ProfileWidget.tsx
      NotificationBell.tsx
      SidebarNavigation.tsx
    parameter/
      ParameterModule.tsx            # Generic parameter page factory
      configs/
        company.config.ts
        inheren.config.ts
        kpmr.config.ts
    worksheet/
      WorksheetModule.tsx            # Generic worksheet page factory
      SteppedFormWizard.tsx
      OriginalValueStore.service.ts
      OverrideValueStore.service.ts
      DetailExpandCard.tsx
      configs/
        source-data.config.ts
        consolidated.config.ts
        profil-risiko.config.ts
    report/
      ReportModule.tsx
      ReportOverviewTable.tsx
      ReportDetailView.tsx
      RatingAdjustmentDialog.tsx
      CompositeScoreCalculator.service.ts
      ReportExportService.ts
      configs/
        profil-risiko-terintegrasi.config.ts
    configuration/
      user-management/
        UserManagementPage.tsx
        AddUserForm.tsx
        EditUserForm.tsx
        user.service.ts
      role-management/
        RoleManagementPage.tsx
        AddRolePage.tsx
        EditRolePage.tsx
        PermissionMatrixEditor.tsx
        role.service.ts
    activity-log/
      ActivityLogPage.tsx
      activity-log.service.ts
      activity-logger.service.ts     # Shared - injected everywhere

  infrastructure/                    # Infrastructure layer
    api/
      api-client.ts
      interceptors.ts
    state/
      store.ts
    storage/
      file-storage.service.ts
    config/
      app.config.ts
      routes.config.ts
```
