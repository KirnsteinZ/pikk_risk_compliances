# Module Design Plan - FSIS (Financial Services Integrated System) V2

> Formerly: Dashboard Konglomerasi Keuangan
> Updated for Phase 1b + 1c requirements

## Table of Contents
1. [Overview](#1-overview)
2. [Key Design Principles](#2-key-design-principles)
3. [Module Architecture Diagram](#3-module-architecture-diagram)
4. [Core Modules (Shared/Reusable)](#4-core-modules-sharedreusable)
5. [Feature Modules (Domain-Specific)](#5-feature-modules-domain-specific)
6. [Module Dependency Map](#6-module-dependency-map)
7. [Database Entity Overview](#7-database-entity-overview)
8. [Future Phase Extensibility](#8-future-phase-extensibility)
9. [Phase 1b Change Log](#9-phase-1b-change-log)
10. [Phase 1c Change Log](#10-phase-1c-change-log)

---

## 1. Overview

This document defines the module design for **FSIS (Financial Services Integrated System)**, formerly known as Dashboard Konglomerasi Keuangan (KK). FSIS is a web application used by Bank Sinarmas (Entitas Utama) and its 12 subsidiary financial institutions (LJK) to consolidate and report integrated risk profiles to OJK.

**Key design goal**: Every module should be **generic, configurable, and reusable** so that the same patterns serve Phase 1 (Profil Risiko Terintegrasi) and future phases (Phase 2: Intragroup & KPMM, Phase 3: Risk Appetite/Tolerance, Phase 4: Stress Testing & Bank Risk Profile) without rewriting.

**Phase 1b additions**: DB-driven dynamic approval workflows, multi-company user-role mapping, Parameter Matrix Profil Risiko, observability infrastructure (telemetry, tracing, middleware logging).

**Phase 1c additions**: Scoring guideline Rating→Score mapping, Worksheet Risk Profile lifecycle redesign (batch generation, re-calculate, delete draft, extended adjustments), Parameter Sandi Acuan (PIC management), Parameter Matrix Data Source (per-sandi bobot), Data Source UI overhaul (quantitative/qualitative composite rows), consolidated dynamic PIC resolution, upload/download Data Source via Excel.

---

## 2. Key Design Principles

| Principle | Description |
|---|---|
| **Entity-Agnostic Core** | Core modules (approval workflow, CRUD, import/export) accept entity type as configuration, not hardcode. |
| **Config-Driven** | Tab structures, form fields, table columns, filter options are driven by configuration/metadata, not baked into components. |
| **DB-Driven Workflows** | Approval stages, transitions, and role requirements are stored entirely in database tables. Workflow changes require zero code deployments — only DB parameter updates. |
| **Role-Per-Company** | A user can belong to multiple companies and hold a different role in each. All access control resolves per (user, company) pair, not just per user. |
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
|  | API Client | | State Mgmt | | Middleware | | File Storage   |   |
|  | (HTTP)     | | (Store)    | | Logging    | | Service        |   |
|  +------------+ +------------+ +------------+ +----------------+   |
|  +------------+ +------------+ +------------+                      |
|  | DB Tele-   | | Distributed| | Activity   |                      |
|  | metry      | | Tracing    | | Logger     |                      |
|  +------------+ +------------+ +------------+                      |
+-------------------------------------------------------------------+
```

---

## 4. Core Modules (Shared/Reusable)

### 4.1 Approval Workflow Module (Fully DB-Driven)

**Purpose**: Implements configurable multi-stage approval lifecycles. All workflow definitions (stages, transitions, required roles, notification triggers) are stored entirely in database tables. **Changing a workflow from 3-stage to 2-stage (or adding a 4th stage) requires only a database update — zero code changes.**

**Why DB-driven**: Phase 1b introduced a requirement where LJK external users use a 2-stage workflow (Maker → Approver) while Bank Sinarmas internal users keep 3 stages (Maker → Checker → Approver). Future phases may add Komite approval as a 4th stage. Hard-coding these variants would create branching logic in code. Instead, the engine reads workflow definitions from the database at runtime.

| Component | Responsibility |
|---|---|
| `ApprovalWorkflowEngine` (Service) | Generic state machine. Reads the workflow definition from `approval_workflow_definitions` table, resolves the current stage, validates the actor's role, and transitions to the next stage. **Contains zero knowledge of specific workflow shapes.** |
| `ApprovalStatusTracker` (Service) | Records every state transition with actor, timestamp, comments, and previous/new stage in `approval_actions` table. |
| `ApprovalActionGuard` (Middleware/Hook) | Before any action, queries the DB to check: (1) Does a workflow definition exist for this entity type + organization type? (2) Is the current user's role (resolved per-company) allowed to act at the current stage? |
| `EmailNotificationTrigger` (Service) | On each transition, looks up `approval_notification_templates` table for the (entity_type, transition_event) pair and sends the configured email. |
| `WorkflowDefinitionAdmin` (Admin UI) | CRUD interface for administrators to create/modify/deactivate workflow definitions without developer involvement. |

**Database tables (the entire workflow is defined here, not in code)**:

```
TABLE: approval_workflow_definitions
  id: UUID (PK)
  entity_type: string              -- e.g., "parameter_company", "worksheet_source"
  organization_type: string        -- e.g., "INTERNAL" (Bank Sinarmas), "LJK_EXTERNAL", "ALL"
  name: string                     -- e.g., "LJK 2-Stage Approval"
  description: string
  is_active: boolean
  created_at: timestamp
  updated_at: timestamp

TABLE: approval_workflow_stages
  id: UUID (PK)
  workflow_definition_id: FK -> approval_workflow_definitions
  stage_order: integer             -- 1, 2, 3, ... (execution order)
  stage_name: string               -- e.g., "maker_submit", "checker_review", "approver_final"
  stage_label: string              -- display name, e.g., "Checker Review"
  required_role: string            -- role that must act at this stage (FK -> roles.name)
  allowed_actions: string[]        -- e.g., ["APPROVE", "REJECT"] or ["SUBMIT"]
  on_approve_next_stage: integer   -- stage_order of next stage on approve (NULL = PUBLISHED)
  on_reject_target_stage: integer  -- stage_order to return to on reject (typically 1 = maker)
  is_final: boolean                -- true if this is the last approval gate
  requires_comment_on_reject: boolean
  created_at: timestamp

TABLE: approval_workflow_instances
  id: UUID (PK)
  workflow_definition_id: FK -> approval_workflow_definitions
  entity_type: string
  entity_id: UUID                  -- the actual record being approved
  current_stage_order: integer     -- which stage the entity is currently at
  status: enum                     -- DRAFT, IN_PROGRESS, APPROVED, REJECTED, PUBLISHED
  initiated_by: FK -> users
  initiated_at: timestamp
  completed_at: timestamp

TABLE: approval_actions
  id: UUID (PK)
  workflow_instance_id: FK -> approval_workflow_instances
  stage_order: integer
  action: enum                     -- SUBMIT, APPROVE, REJECT, REVISE
  actor_id: FK -> users
  actor_role: string
  actor_company_id: FK -> companies
  comments: text
  acted_at: timestamp

TABLE: approval_notification_templates
  id: UUID (PK)
  workflow_definition_id: FK -> approval_workflow_definitions
  transition_event: string         -- e.g., "SUBMITTED", "APPROVED", "REJECTED"
  email_template_id: string
  notify_roles: string[]           -- which roles to notify
  notify_initiator: boolean
```

**How workflows are resolved at runtime**:
```
1. User submits entity X of type "worksheet_source"
2. Engine queries: SELECT * FROM approval_workflow_definitions
     WHERE entity_type = 'worksheet_source'
       AND organization_type IN (user.organization_type, 'ALL')
       AND is_active = true
3. Engine loads all stages for this definition, ordered by stage_order
4. Engine creates an approval_workflow_instances record at stage_order = 1
5. On each action, engine:
   a. Checks actor's role matches stage.required_role
   b. If APPROVE and not is_final: advance current_stage_order to on_approve_next_stage
   c. If APPROVE and is_final: set status = APPROVED/PUBLISHED
   d. If REJECT: set current_stage_order = on_reject_target_stage
   e. Record the action in approval_actions
   f. Fire notification via approval_notification_templates lookup
```

**Example: Same entity, different workflows by organization type**:

```
-- Bank Sinarmas Internal: 3-stage (Maker -> Checker -> Approver)
INSERT INTO approval_workflow_definitions (entity_type, organization_type, name)
  VALUES ('worksheet_source', 'INTERNAL', 'Internal 3-Stage');

INSERT INTO approval_workflow_stages (workflow_definition_id, stage_order, stage_name, required_role, allowed_actions, on_approve_next_stage, on_reject_target_stage, is_final)
  VALUES (def_id, 1, 'maker_submit',     'MAKER',    '["SUBMIT"]',  2,    NULL, false),
         (def_id, 2, 'checker_review',   'CHECKER',  '["APPROVE","REJECT"]', 3, 1, false),
         (def_id, 3, 'approver_final',   'APPROVER', '["APPROVE","REJECT"]', NULL, 1, true);

-- LJK External: 2-stage (Maker -> Approver, no Checker)
INSERT INTO approval_workflow_definitions (entity_type, organization_type, name)
  VALUES ('worksheet_source', 'LJK_EXTERNAL', 'LJK 2-Stage');

INSERT INTO approval_workflow_stages (workflow_definition_id, stage_order, stage_name, required_role, allowed_actions, on_approve_next_stage, on_reject_target_stage, is_final)
  VALUES (def_id, 1, 'maker_submit',     'MAKER',    '["SUBMIT"]',  2,    NULL, false),
         (def_id, 2, 'approver_final',   'APPROVER', '["APPROVE","REJECT"]', NULL, 1, true);

-- Phase 3 RART: 4-stage (Maker -> Checker -> Approver -> Komite)
-- Just add another row with stage_order = 4, required_role = 'KOMITE', is_final = true
-- and update stage 3's is_final to false, on_approve_next_stage to 4
```

**Reuse points**:
- Phase 1b: LJK 2-stage vs Internal 3-stage — same code, different DB rows.
- Phase 2 (Intragroup, KPMM) → insert new workflow definition rows.
- Phase 3 (RART) → insert 4-stage definition with Komite as final gate.
- Phase 4 (Stress Testing) → insert definition with scenario-approval stages.
- Any future change → admin modifies DB rows, no deployment needed.

---

### 4.2 CRUD Engine Module

**Purpose**: Generic Create/Read/Update/Delete operations for any entity, coupled with the approval workflow.

| Component | Responsibility |
|---|---|
| `CrudService<T>` (Service) | Generic service accepting entity type `T`, providing `create()`, `read()`, `update()`, `delete()`, `list()`. |
| `EntityValidator<T>` (Service) | Validates entity fields before save, using a field-schema definition. |
| `SoftDeleteHandler` (Service) | Handles soft-delete with audit trail instead of hard delete. |
| `ActionDisableGuard` (Service) | **(Phase 1c - NEW)** Conditionally disables actions based on entity status. E.g., disables DELETE for published Worksheet Data Source entities (REQ_021). Configured via `disabledActions` in CrudConfig. |

**Configuration interface**:
```
CrudConfig<T> {
  entityName: string
  fields: FieldDefinition[]        // schema for validation
  softDelete: boolean
  requiresApproval: boolean        // if true, create/update enters approval workflow
  approvalConfig?: ApprovalWorkflowConfig
  disabledActions?: DisabledActionRule[]  // Phase 1c: conditionally disable actions
}

// Phase 1c: conditional action disable rules
DisabledActionRule {
  action: 'DELETE' | 'EDIT' | 'UPDATE'
  condition: (entity: T) => boolean   // e.g., (e) => e.status === 'PUBLISHED'
  message?: string                    // tooltip text explaining why disabled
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
| `ThresholdEditor` (UI Component) | Specialized sub-form for scoring guidelines (score, min%, max%, guide text) with "Add New Row" capability. Used by Parameter Inheren. **(Phase 1c)**: Extended with **Rating column** (1-5) and **Score mapping** — each threshold row now maps to a Rating, and each Rating maps to a Score value (3-step lookup: ratio → threshold → Rating → Score). |
| `CompositeRowField` (UI Component) | **(Phase 1c - NEW)** Renders a structured row with multiple sub-fields in a single logical field. Used by Worksheet Data Source to render: **Value** (numeric input or dropdown) + **Petunjuk Pengisian** (read-only pre-filled text) + **Keterangan** (optional free text). Supports two variants: `QUANTITATIVE` (numeric Value) and `QUALITATIVE` (dropdown Value with configurable options like 1-5 or 1-2). |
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

// Phase 1c: CompositeRowField configuration
CompositeRowFieldConfig {
  variant: 'QUANTITATIVE' | 'QUALITATIVE'
  valueField: {
    type: 'NUMBER' | 'DROPDOWN'
    options?: string[]             // for QUALITATIVE: e.g., ["1","2","3","4","5"] or ["1","2"]
    required: boolean
    placeholder?: string           // empty by default (Phase 1c: no "0.00" default)
  }
  petunjukField: {
    type: 'READONLY_TEXT'
    sourceField: string            // field name from sandi acuan master data
  }
  keteranganField: {
    type: 'TEXTAREA'
    required: false
    placeholder: string
  }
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
| `DraftService` (Service) | CRUD operations for draft records, linked to entity type and user. **(Phase 1c)**: Includes `deleteDraft()` with confirmation dialog and audit logging. |
| `DraftAutoSave` (Hook) | Periodically auto-saves form state as a draft. |
| `DraftListView` (UI Component) | Uses DataTable module for the "Draft" tab with columns: Draft Name, Created Date, Last Modified. **(Phase 1c)**: Adds **Delete** action in three-dot menu for authorized roles (e.g., MLERM Maker for Worksheet Risk Profile drafts). |
| `DraftDeleteConfirmation` (UI Component) | **(Phase 1c - NEW)** Confirmation popup for draft deletion. Shows entity name and warns that deletion is irreversible. |

**Configuration interface**:
```
DraftConfig {
  entityType: string
  autoSaveInterval?: number        // ms, optional
  maxDraftsPerUser?: number
  allowDelete: boolean             // Phase 1c: whether drafts can be deleted (default true)
  deleteRoles?: RoleType[]         // Phase 1c: which roles can delete drafts
  saveButtonLabel?: string         // Phase 1c: e.g., "Save as draft" (renamed from "Draft" per REQ_020)
}
```

---

### 4.9 Role & Permission Module (Multi-Company Model)

**Purpose**: Central authority for access control. A user can belong to **multiple companies** and hold a **different role in each company**. All permission checks resolve against the (user, company) pair, not just the user alone.

**Why multi-company**: Phase 1b requires that LJK users can only input datasource data for their assigned PIC (company). Rather than a simple per-company restriction, the design supports users who operate across multiple entities — each with a potentially different role (e.g., Maker at Company A, Approver at Company B).

| Component | Responsibility |
|---|---|
| `RoleService` (Service) | Resolves the current user's role **for the active company context**. A user switching between companies sees different permissions. |
| `CompanyContextResolver` (Service) | Determines which company the user is currently operating under (from URL, selector, or session). |
| `PermissionGuard` (Middleware/Hook) | Protects routes and actions based on the user's role **in the current company context**. |
| `CompanyAccessGuard` (Middleware/Hook) | Ensures users can only read/write data belonging to companies they are assigned to. Blocks cross-company data access. |
| `RoleBasedRenderer` (UI Wrapper) | Conditionally renders child components based on the user's role in the current company. |
| `CompanySwitcher` (UI Component) | Dropdown in the header for users with multiple company assignments to switch active company context. |

**Role types from PRD**:
```
enum RoleType {
  MAKER       // Inputer - creates/edits/revises parameters and worksheets
  CHECKER     // Reviewer - verifies maker's submissions, can override values
  APPROVER    // Final approval, can reject back to maker
  ADMIN       // IT UM / IT Product Support - system parameter access only
}
```

**Database tables for multi-company role mapping**:

```
TABLE: users
  id: UUID (PK)
  nik: string (unique)
  name: string
  email: string
  status: enum (ACTIVE, LOCKED, INACTIVE)
  organization_type: enum (INTERNAL, LJK_EXTERNAL)
  created_at: timestamp

TABLE: user_company_roles
  id: UUID (PK)
  user_id: FK -> users
  company_id: FK -> companies
  role_id: FK -> roles
  is_primary: boolean            -- default company on login
  is_active: boolean
  assigned_at: timestamp
  assigned_by: FK -> users
  UNIQUE(user_id, company_id)    -- one role per company per user

TABLE: roles
  id: UUID (PK)
  name: string                   -- e.g., "MAKER", "CHECKER", "APPROVER", "ADMIN"
  display_name: string
  status: enum (ACTIVE, INACTIVE)

TABLE: role_permissions
  id: UUID (PK)
  role_id: FK -> roles
  entity_type: string            -- e.g., "parameter_company", "worksheet_source"
  actions: string[]              -- e.g., ["CREATE", "READ", "UPDATE", "DELETE", "EXPORT"]
  accessible_tabs: string[]      -- e.g., ["published", "draft", "need_action"]
  accessible_menus: string[]     -- e.g., ["parameter", "worksheet", "report"]
```

**Permission resolution flow**:
```
1. User logs in → system loads all user_company_roles for this user
2. If user has multiple companies → show CompanySwitcher, default to is_primary = true
3. User selects/switches company → CompanyContextResolver sets active (user_id, company_id)
4. On any action:
   a. CompanyAccessGuard checks: does user_company_roles contain (user_id, target_company_id)?
   b. PermissionGuard resolves: user's role for active company → role_permissions → allowed?
5. Data queries are automatically scoped: WHERE company_id IN (user's assigned company IDs)
```

**Example: User with multiple company assignments**:
```
-- User "John" is Maker at Sinarmas Sekuritas and Approver at Sinarmas Insurance
INSERT INTO user_company_roles (user_id, company_id, role_id, is_primary)
  VALUES ('john_id', 'sekuritas_id', 'maker_role_id', true),
         ('john_id', 'insurance_id', 'approver_role_id', false);

-- When John selects Sinarmas Sekuritas: he can CREATE worksheets
-- When John switches to Sinarmas Insurance: he can APPROVE worksheets but not CREATE
```

---

## 5. Feature Modules (Domain-Specific)

### 5.1 Auth Module

**Composes**: Role & Permission Module (Multi-Company), Notification Module

| Component | Responsibility |
|---|---|
| `LoginPage` (Page) | NIK + password login form. **Title: "Financial Services Integrated System (FSIS)"** (Phase 1b — renamed from "Web Integrasi Konglomerasi"). |
| `AuthService` (Service) | Handles login, logout, session management, token refresh. On login, loads the user's `user_company_roles` and sets the primary company as the active context. |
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

This module handles **Parameter Company**, **Parameter Inheren**, **Parameter KPMR**, **Parameter Matrix Profil Risiko** (Phase 1b), **Parameter Sandi Acuan** (Phase 1c), and **Parameter Matrix Data Source** (Phase 1c) as six instances of the same configurable architecture.

| Sub-Module | Entity-Specific Configuration |
|---|---|
| `ParameterCompany` | Fields: Company Name, Address, Phone Number, Internal/External toggle. |
| `ParameterInheren` | Fields: Profil Risiko with sub-fields (Type of Data, Tipe Scoring Guideline, Bobot Value, Threshold settings). Uses ThresholdEditor component. **(Phase 1c)**: ThresholdEditor extended with **Rating** column (1-5) and **Score** mapping. Threshold min/max visible in **View mode** for Checker/Approver (REQ_002). |
| `ParameterKPMR` | Fields: Profil Risiko with Bobot Value. |
| `ParameterMatrixProfilRisiko` | **(Phase 1b - NEW)** Fields: Jenis Risiko, Bobot Inheren (%), Bobot KPMR (%), Formula Komposit. Manages weight values used in report score calculations. |
| `ParameterSandiAcuan` | **(Phase 1c - NEW)** PIC assignment management per sandi acuan. Two tabs: Inherent / KPMR. Configures which LJK companies must fill each sandi acuan via 3 modes: All LJK, Company Type, or Individual LJK. Replaces static `datasource_codes.applicable_ljk` with dynamic UI-managed assignment. |
| `ParameterMatrixDataSource` | **(Phase 1c - NEW)** Per-sandi bobot (weight) management within a risk type. Detail view shows LJK breakdown. Editable bobot column (numeric only). Submit → Approval flow. |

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
  approvalWorkflow: "resolved_from_db",   // DB-driven, not hardcoded (Phase 1b)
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
  approvalWorkflow: "resolved_from_db",   // DB-driven, not hardcoded (Phase 1b)
  tabs: ["published", "status_approval", "need_action", "draft"],
}

// Parameter KPMR instance - same structure, different fields
const kpmrConfig: ParameterModuleConfig = { ... }

// Parameter Matrix Profil Risiko instance (Phase 1b - NEW)
const matrixProfilRisikoConfig: ParameterModuleConfig = {
  entityType: "parameter_matrix_profil_risiko",
  title: "Parameter Matrix Profil Risiko",
  summaryColumns: [
    { field: "riskType", label: "Jenis Risiko", sortable: true },
    { field: "inherentWeight", label: "Bobot Inheren (%)", sortable: true },
    { field: "kpmrWeight", label: "Bobot KPMR (%)", sortable: true },
    { field: "compositeFormula", label: "Formula Komposit", sortable: false },
  ],
  formFields: [
    { name: "riskType", type: "DROPDOWN", required: true, label: "Jenis Risiko",
      options: riskTypeOptions },
    { name: "inherentWeight", type: "NUMBER", required: true, label: "Bobot Inheren (%)",
      validationRules: [{ type: "RANGE", min: 0, max: 100 }] },
    { name: "kpmrWeight", type: "NUMBER", required: true, label: "Bobot KPMR (%)",
      validationRules: [{ type: "RANGE", min: 0, max: 100 }] },
  ],
  importExport: { ... },
  approvalWorkflow: "resolved_from_db",   // DB-driven, not hardcoded
  tabs: ["published", "status_approval", "need_action", "draft"],
}
```

**Parameter Matrix Profil Risiko (Phase 1b - NEW)**:

This new sub-menu under Parameter allows authorized users to dynamically adjust the weight values (bobot) used in the Worksheet Profil Risiko and Report for Inherent, KPMR, and Composite score calculations. Previously weights were fixed in code; now they are managed as a parameter entity with full approval workflow.

```
TABLE: parameter_matrix_profil_risiko
  id: UUID (PK)
  risk_type: string              -- e.g., "Risiko Kredit", "Risiko Pasar"
  inherent_weight: decimal       -- percentage weight for Inheren score
  kpmr_weight: decimal           -- percentage weight for KPMR score
  composite_formula: string      -- optional custom formula override
  effective_from: date           -- when this weight becomes active
  effective_until: date          -- NULL = currently active
  status: ApprovalStatus
  version: integer               -- for audit trail
  created_by: FK -> users
  created_at: timestamp
```

The `CompositeScoreCalculator` in the Report Module reads from this table at report generation time, ensuring that weight changes are immediately reflected without code deployment.

**Parameter Sandi Acuan (Phase 1c - NEW)**:

New sub-menu under Parameter for managing **PIC (Person In Charge) assignment** per sandi acuan. This replaces the static `datasource_codes.applicable_ljk` field with a dynamic, UI-managed PIC assignment system. MLERM users can configure which LJK companies must fill each sandi acuan without developer involvement.

```
// Parameter Sandi Acuan config instance (Phase 1c)
const sandiAcuanConfig: ParameterModuleConfig = {
  entityType: "parameter_sandi_acuan",
  title: "Parameter - Sandi Acuan",
  tabs: ["inherent", "kpmr"],                // two header tabs
  summaryColumns: [
    { field: "sandiCode", label: "Sandi", sortable: true },
    { field: "riskType", label: "Risiko", sortable: true, filterable: true },
    { field: "permintaanData", label: "Permintaan Data", sortable: true },
    { field: "picMode", label: "PIC Mode", sortable: true },
    { field: "picCount", label: "Jumlah PIC", sortable: true },
  ],
  searchableFields: ["sandiCode", "riskType", "permintaanData"],
  approvalWorkflow: "resolved_from_db",
}

TABLE: sandi_acuan_pic_mapping
  id: UUID (PK)
  sandi_code: integer             -- FK -> datasource_codes.kode_sandi
  tab_type: enum                  -- INHERENT | KPMR
  pic_mode: enum                  -- ALL_LJK | COMPANY_TYPE | INDIVIDUAL_LJK
  company_type_filter: string[]   -- used when pic_mode = COMPANY_TYPE (e.g., ["Asuransi", "Multifinance"])
  individual_ljk_ids: UUID[]      -- used when pic_mode = INDIVIDUAL_LJK
  updated_by: FK -> users
  updated_at: timestamp

-- PIC mode resolution:
-- ALL_LJK: all 13 LJK companies must fill this sandi
-- COMPANY_TYPE: only companies matching the company_type (from Parameter Company) must fill
-- INDIVIDUAL_LJK: specific company IDs explicitly selected
```

**PIC Assignment popup** (REQ_018): Radio button with 3 options:
1. **All LJK** — all companies are PIC
2. **Company Type** — filter by company type (e.g., Asuransi, Bank, Sekuritas, Multifinance). Company types come from `companies.company_type` field (future Phase: parameterized Company Type CRUD).
3. **Individual LJK** — checkbox list of specific companies

**Parameter Matrix - Data Source (Phase 1c - NEW)**:

New sub-tab under Parameter Matrix for managing **bobot (weight) per sandi acuan** within a risk type. This provides granular weight control at the data source level (e.g., the weight of "Gap" calculation in Risiko Stratejik).

```
// Parameter Matrix Data Source config instance (Phase 1c)
const matrixDataSourceConfig: ParameterModuleConfig = {
  entityType: "parameter_matrix_data_source",
  title: "Parameter Matrix - Data Source",
  summaryColumns: [
    { field: "riskType", label: "Risiko", sortable: true },
    { field: "sandiCode", label: "Sandi Acuan", sortable: true },
    { field: "permintaanData", label: "Permintaan Data", sortable: false },
    { field: "bobot", label: "Bobot", sortable: true },
  ],
  formFields: [
    { name: "bobot", type: "NUMBER", required: true, label: "Bobot",
      validationRules: [{ type: "NUMERIC_ONLY" }] },
  ],
  approvalWorkflow: "resolved_from_db",
  tabs: ["published", "status_approval", "need_action", "draft"],
}

TABLE: parameter_matrix_data_source
  id: UUID (PK)
  risk_type: string              -- e.g., "Risiko Stratejik"
  sandi_code: integer            -- FK -> datasource_codes.kode_sandi
  permintaan_data: string        -- label from sandi acuan
  bobot: decimal                 -- weight value (numeric only)
  ljk_breakdown: JSONB           -- per-LJK detail from Parameter Company (read-only display)
  status: ApprovalStatus
  version: integer
  created_by: FK -> users
  created_at: timestamp
```

**Scoring Guideline Rating → Score mapping (Phase 1c - REQ_001)**:

The ThresholdEditor in Parameter Inheren is extended with a new 3-step scoring pipeline:

```
TABLE: parameter_inheren_thresholds (UPDATED Phase 1c)
  id: UUID (PK)
  parameter_inheren_id: FK -> parameter_inheren
  score: decimal                 -- existing: the threshold score
  min_value: decimal             -- existing: minimum threshold %
  max_value: decimal             -- existing: maximum threshold %
  guide_text: text               -- existing: scoring guideline text
  rating: integer                -- Phase 1c NEW: rating value (1-5)
  mapped_score: decimal          -- Phase 1c NEW: score derived from rating

-- Scoring pipeline (Phase 1c):
-- Step 1: Calculate ratio from assessment factor (e.g., 2.94%)
-- Step 2: Map ratio to threshold range (min <= ratio < max) → get Rating (e.g., Rating = 3)
-- Step 3: Map Rating to Score via mapped_score (e.g., Score = 60)
```

**Pages provided by Parameter Module (auto-generated per config)**:
- Summary Page (with tabs: Published, Status Approval, Need Action, Draft)
- Detail View Page
- Add New / Edit / Revise Form Page
- All use shared DataTable, Form Engine, Approval Workflow

---

### 5.4 Worksheet Module

**Composes**: CRUD Engine, Approval Workflow, Data Table, Form Engine, Import/Export Engine, Draft Management, Notification, Confirmation Dialog, Role & Permission (CompanyAccessGuard)

| Component | Responsibility |
|---|---|
| `WorksheetSourceData` (Sub-Module) | Input form for Inherent + KPMR data per risk type, month, and year. **Data input is scoped to the user's active company via CompanyAccessGuard.** **(Phase 1c)**: Uses `CompositeRowField` for structured input (Value + Petunjuk Pengisian + Keterangan). No default "0.00" — fields start empty with mandatory validation. Inherent splits into Kuantitatif (numeric) and Kualitatif (dropdown 1-5 or 1-2). KPMR uses dropdown rating 1-5. Delete disabled for published entries (REQ_021). Button renamed to "Save as draft" (REQ_020). |
| `WorksheetSourceUpload` (Sub-Module) | **(Phase 1c - NEW)** Upload Data Source via Excel file for all risk types (REQ_016). Uses Import/Export Engine with per-risk-type template mapping. |
| `WorksheetSourceTemplateDownload` (Sub-Module) | **(Phase 1c - NEW)** Download template for Data Source upload (REQ_017). Generates Excel template with correct sandi acuan headers per risk type. |
| `WorksheetConsolidated` (Sub-Module) | Read-only consolidated view (Inherent tab + KPMR tab). **(Phase 1c)**: Adds **Sandi Acuan column**. Value cells display **Value + Keterangan** (with line break). Dynamically includes new PIC LJK companies when they publish Data Source (REQ_006). Excel download capability (REQ_007). |
| `WorksheetProfilRisiko` (Sub-Module) | Combined view for risk profile data. **(Phase 1c - MAJOR REDESIGN)**: See detailed redesign below. |
| `SteppedFormWizard` (UI Component) | Multi-step form (Step 1: Select risk type/month/year -> Step 2: Fill Inherent -> Step 3: Fill KPMR -> Step 4: Confirm & Submit). |
| `OriginalValueStore` (Service) | Stores original (OG) values that cannot be edited once saved. |
| `OverrideValueStore` (Service) | Stores override values separately; override takes precedence over OG for reporting. |
| `DetailExpandCard` (UI Component) | Expandable card showing sub-category details. |
| `ConsolidationEngine` (Service) | Aggregates datasource values across LJK companies. **Supports per-kode-sandi aggregation logic** (SUM or AVERAGE) driven by the `datasource_codes` table. **(Phase 1c)**: Now resolves PIC list dynamically from `sandi_acuan_pic_mapping` table instead of static `datasource_codes.applicable_ljk`. |
| `RiskProfileGenerator` (Service) | **(Phase 1c - NEW)** Batch-generates all 12 risk profiles for a given period. Auto-creates all risk type entries at once instead of one-by-one. |
| `RiskProfileRecalculator` (Service) | **(Phase 1c - NEW)** Re-calculates a specific risk (or all risks via "Semua Risiko") within an existing Worksheet Risk Profile. Re-runs consolidation + scoring and replaces previous values. |
| `ScoreRatingAdjuster` (Service) | **(Phase 1c - NEW)** Handles adjustment of Score & Rating for Inherent, KPMR, **Komposit** (new), and **Final Rating Profil Risiko LJK** (new). Adjusted values appear only in "After Adjustment" table. |
| `PicStatusIndicator` (UI Component) | **(Phase 1c - NEW)** Shows per-risk PIC completion status: **Success** (all PIC LJK published) or **In-progress** (some missing). Clickable icon opens popup listing unpublished LJK. Cross-references `sandi_acuan_pic_mapping` against published Data Sources. |
| `BeforeAfterMatrix` (UI Component) | **(Phase 1c - NEW)** Renders dual summary/matrix tables: "Before Adjustment" (system-calculated values) and "After Adjustment" (with manual adjustments applied). |

**Key data model concept**:
```
WorksheetSourceData {
  id: UUID
  riskType: string             // "Risiko Kredit", "Risiko Pasar", etc.
  month: number
  year: number
  companyId: UUID              // scoped to user's active company
  inherentData: InherentDataRow[]
  kpmrData: KpmrDataRow[]
  originalTable: OriginalRecord[]   // immutable after first save
  overrideTable: OverrideRecord[]   // editable, takes precedence
  status: ApprovalStatus
  createdBy: UserId
  ...
}
```

**Consolidation aggregation logic (Phase 1b)**:

Previously all datasource consolidation used SUM. Phase 1b introduces kode sandi 300-304 (Insurance risk ratios) that must use AVERAGE instead. The aggregation method is now **per-kode-sandi configurable** via the `datasource_codes` table:

```
TABLE: datasource_codes
  id: UUID (PK)
  kode_sandi: integer (unique)    -- e.g., 177, 300, 301
  label: string                   -- e.g., "Cadangan Teknis Periode Berjalan"
  risk_type: string               -- e.g., "Risiko Imbal Hasil", "Risiko Asuransi"
  aggregation_method: enum        -- SUM | AVERAGE
  applicable_ljk: string[]        -- which LJK companies provide this code (PIC mapping)
  is_active: boolean
  created_at: timestamp

-- Examples:
INSERT INTO datasource_codes (kode_sandi, label, risk_type, aggregation_method)
  VALUES (177, 'Pendapatan Bunga', 'Risiko Imbal Hasil', 'SUM'),
         (300, 'Rasio Cadangan Teknis terhadap Premi Neto', 'Risiko Asuransi', 'AVERAGE'),
         (301, 'Rasio Klaim Bruto/Premi Bruto', 'Risiko Asuransi', 'AVERAGE'),
         (302, 'Rasio Klaim Neto/Premi Neto', 'Risiko Asuransi', 'AVERAGE'),
         (303, 'Rasio Premi Neto/Modal Sendiri', 'Risiko Asuransi', 'AVERAGE'),
         (304, 'Rasio Pembatalan Polis', 'Risiko Asuransi', 'AVERAGE');
```

**ConsolidationEngine logic**:
```
for each kode_sandi in worksheet:
  config = SELECT aggregation_method FROM datasource_codes WHERE kode_sandi = ?
  values = SELECT value FROM worksheet_values WHERE kode_sandi = ? AND company_id IN (applicable_ljk)
  if config.aggregation_method == 'SUM':
    consolidated_value = SUM(values)
  else if config.aggregation_method == 'AVERAGE':
    consolidated_value = AVG(values)
```

**PIC (Person In Charge) mapping for datasource codes**:

Each kode sandi is mapped to specific LJK companies that must provide the data. This is stored in the `datasource_codes.applicable_ljk` column. The PIC mapping determines:
1. Which companies see the input field for a given kode sandi
2. Which values are included in the consolidation calculation

**Tabs**: Published, Status Approval, Need Action, Draft (same DataTable + TabContainer from core).

**Worksheet Risk Profile — Phase 1c Lifecycle Redesign (REQ_008–015)**:

The Worksheet Risk Profile flow is completely redesigned in Phase 1c. Key changes:

```
Previous flow (Phase 1):
  User adds risks ONE BY ONE → each risk generates immediately → no delete → no re-calculate

New flow (Phase 1c):
  1. MLERM Maker creates Worksheet Risk Profile for a period (e.g., December 2025)
  2. System AUTO-GENERATES all 12 risk types at once
  3. Maker can adjust rasio penilaian (qualitative) and rating (qualitative + quantitative) per risk
  4. Maker can SAVE AS DRAFT → can DELETE DRAFT (REQ_012)
  5. If parameter changes or new data source published → Maker can RE-CALCULATE
     per risk or "Semua Risiko" for all 12 (REQ_013)
  6. Maker submits → Checker reviews (can adjust score & rating) → Approver approves
  7. On PUBLISH → Report Integrated Risk Profile auto-generated by system (REQ_011 step 7)
```

**Before/After Adjustment Matrix (REQ_014)**:

Two summary tables are displayed side by side:
- **Before Adjustment**: System-calculated values (from consolidation + scoring pipeline). Updated on initial generation and re-calculate.
- **After Adjustment**: Reflects manual score/rating adjustments. Initially identical to Before Adjustment.

Adjustment scope (Phase 1c extends from 2 to 4 dimensions):

| Dimension | Phase 1 | Phase 1c |
|---|---|---|
| Inherent Score & Rating | per risk type per LJK | per risk type per LJK (unchanged) |
| KPMR Score & Rating | per risk type per LJK | per risk type per LJK (unchanged) |
| **Komposit Score & Rating** | N/A | **(NEW)** per risk type per LJK |
| **Final Rating Profil Risiko LJK** | N/A | **(NEW)** one rating per LJK across all risks |

```
// Komposit adjustment (REQ_014 Enhancement 2):
// In detail view per risk, dropdown "Choose Parameter" now includes "Komposit"
// User can adjust Score and Rating for Komposit per LJK
// Note: composite score & rating do NOT auto-recalculate on inherent/KPMR adjustment

// Final Rating adjustment (REQ_014 Enhancement 3):
// "Profil Risiko LJK" rating in Before Adjustment table is clickable
// Opens popup for final rating override
// Updated value appears in After Adjustment table only
```

**PIC Status Indicator (REQ_015)**:

```
For each risk type in the Worksheet Risk Profile:
  pic_required = resolve PIC list from sandi_acuan_pic_mapping for this risk
  pic_published = SELECT company_id FROM worksheet_source_data
                  WHERE risk_type = ? AND month = ? AND year = ? AND status = 'PUBLISHED'
  if pic_published.count == pic_required.count:
    status = SUCCESS (green checkmark)
  else:
    status = IN_PROGRESS (yellow indicator)
    missing_ljk = pic_required - pic_published
    // clicking icon shows popup with missing_ljk list
```

**Remove PIC validation (REQ_010)**: Previously, Worksheet Risk Profile could not be created if not all PIC LJK had published Data Source. This validation is removed — partial data is now allowed.

**Formula changes (REQ_008, REQ_009)**: Risk Profile Inherent and KPMR calculation formulas are updated per the referenced "Risk Profile Revamp" and "KPMR Penilaian" sheets. The formulas are read from `parameter_inheren_thresholds` (with new Rating → Score mapping) and `parameter_matrix_data_source` (for per-sandi bobot).

---

### 5.5 Report Module

**Composes**: Data Table, Role & Permission, Notification, Confirmation Dialog

| Component | Responsibility |
|---|---|
| `ReportProfilRisikoTerintegrasi` (Page) | Overview and detail pages for the integrated risk profile report. **(Phase 1c)**: Report is now **auto-generated** when Worksheet Risk Profile is published (not manually triggered). Uses the "After Adjustment" values from the published Worksheet Risk Profile. |
| `ReportOverviewTable` (UI Component) | Summary table listing all report periods. |
| `ReportDetailView` (UI Component) | Detailed breakdown of a specific report with per-risk-type scoring. **(Phase 1c)**: Reflects the full 4-dimension adjustment (Inherent, KPMR, Komposit, Final Rating) from the published Worksheet Risk Profile. |
| `RatingAdjustmentDialog` (UI Component) | Pop-up to adjust the rating with confirmation. **(Phase 1c)**: Rating adjustments now happen in Worksheet Risk Profile (upstream), not in the Report directly. Report shows the final adjusted values as read-only. |
| `CompositeScoreCalculator` (Service) | Computes composite scores. **Reads weight values from `parameter_matrix_profil_risiko` table** (Phase 1b) instead of hardcoded weights. **(Phase 1c)**: Also reads per-sandi bobot from `parameter_matrix_data_source` table. Uses 3-step scoring pipeline (ratio → threshold → Rating → Score) from updated `parameter_inheren_thresholds`. |
| `AssessmentFactorResolver` (Service) | Resolves sandi acuan for risk assessment ratios. **Supports both formula-based references (legacy) and direct kode sandi references (Phase 1b).** |
| `ReportExportService` (Service) | Generates final report in Excel/PDF format for OJK submission. |

**Sandi Acuan change (Phase 1b)**:

Insurance risk (Risiko Asuransi) assessment factors previously used calculated formula references like `(126/127)*999`. Phase 1b replaces these with direct kode sandi references (300-304). The `AssessmentFactorResolver` abstracts this:

```
TABLE: assessment_factor_definitions
  id: UUID (PK)
  risk_type: string                  -- e.g., "Risiko Asuransi"
  factor_code: string                -- e.g., "1.1", "1.2.1", "1.2.2", "1.3", "1.4"
  factor_label: string               -- e.g., "Rasio Cadangan Teknis terhadap Premi Neto"
  resolution_type: enum              -- DIRECT_KODE | FORMULA
  direct_kode_sandi: integer         -- used when resolution_type = DIRECT_KODE (e.g., 300)
  formula_expression: string         -- used when resolution_type = FORMULA (e.g., "(126/127)*999")
  is_active: boolean

-- Phase 1b migration: change from FORMULA to DIRECT_KODE
UPDATE assessment_factor_definitions SET resolution_type = 'DIRECT_KODE', direct_kode_sandi = 300
  WHERE factor_code = '1.1' AND risk_type = 'Risiko Asuransi';
UPDATE assessment_factor_definitions SET resolution_type = 'DIRECT_KODE', direct_kode_sandi = 301
  WHERE factor_code = '1.2.1' AND risk_type = 'Risiko Asuransi';
UPDATE assessment_factor_definitions SET resolution_type = 'DIRECT_KODE', direct_kode_sandi = 302
  WHERE factor_code = '1.2.2' AND risk_type = 'Risiko Asuransi';
UPDATE assessment_factor_definitions SET resolution_type = 'DIRECT_KODE', direct_kode_sandi = 303
  WHERE factor_code = '1.3' AND risk_type = 'Risiko Asuransi';
UPDATE assessment_factor_definitions SET resolution_type = 'DIRECT_KODE', direct_kode_sandi = 304
  WHERE factor_code = '1.4' AND risk_type = 'Risiko Asuransi';
```

**AssessmentFactorResolver logic**:
```
resolve(factor_code, risk_type):
  def = SELECT * FROM assessment_factor_definitions WHERE factor_code = ? AND risk_type = ?
  if def.resolution_type == 'DIRECT_KODE':
    return SELECT value FROM worksheet_values WHERE kode_sandi = def.direct_kode_sandi
  else:
    return evaluate(def.formula_expression)  // parse and compute from multiple kode sandi values
```

**Future extension points**:
- Phase 2: Add `ReportKPMM` and `ReportIntragroup` as sibling instances.
- Phase 4: Add `ReportStressTesting` and `ReportProfilRisikoBank`.

---

### 5.6 Configuration Module

**Composes**: CRUD Engine, Data Table, Role & Permission, Notification

#### 5.6.1 User Management
| Component | Responsibility |
|---|---|
| `UserManagementPage` (Page) | Lists all users with Name, Email, Organization Type, Status, and their company-role assignments. |
| `AddUserForm` (UI Component) | Form to create new user accounts with **multi-company role assignment** (Phase 1b). Allows assigning one role per company. |
| `EditUserForm` (UI Component) | Form to modify user details and manage company-role mappings. Can add/remove company assignments. |
| `UserCompanyRoleEditor` (UI Component) | **(Phase 1b - NEW)** Sub-form within AddUser/EditUser that manages the `user_company_roles` table. Shows a list of (Company, Role, Is Primary) rows with add/remove. |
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
  -> Role & Permission Module (Multi-Company)
  -> Notification Module
  -> Activity Log (ActivityLogger)

Dashboard Module
  -> Data Table Module
  -> Role & Permission Module (Multi-Company)
  -> Notification Module

Parameter Module (Company, Inheren, KPMR, Matrix Profil Risiko, Sandi Acuan [1c], Matrix Data Source [1c])
  -> CRUD Engine Module (+ ActionDisableGuard [1c])
  -> Approval Workflow Module (DB-Driven)
  -> Data Table Module
  -> Form Engine Module (+ ThresholdEditor Rating/Score [1c])
  -> Import/Export Engine Module
  -> Draft Management Module
  -> Notification Module
  -> Confirmation Dialog Module
  -> Role & Permission Module (Multi-Company)
  -> Activity Log (ActivityLogger)

Worksheet Module (Source Data, Consolidated, Profil Risiko)
  -> CRUD Engine Module (+ ActionDisableGuard for published delete [1c])
  -> Approval Workflow Module (DB-Driven)
  -> Data Table Module
  -> Form Engine Module (+ CompositeRowField [1c])
  -> Import/Export Engine Module (+ upload/download Data Source [1c])
  -> Draft Management Module (+ delete draft [1c])
  -> Notification Module
  -> Confirmation Dialog Module
  -> Role & Permission Module (Multi-Company, CompanyAccessGuard)
  -> Activity Log (ActivityLogger)
  -> ConsolidationEngine (SUM/AVERAGE per kode sandi, dynamic PIC from sandi_acuan_pic_mapping [1c])
  -> RiskProfileGenerator (batch generation [1c])
  -> RiskProfileRecalculator (per-risk re-calculate [1c])
  -> ScoreRatingAdjuster (Inherent/KPMR/Komposit/Final Rating [1c])
  -> PicStatusIndicator (PIC completion tracking [1c])
  -> BeforeAfterMatrix (dual adjustment tables [1c])
  -> Parameter Sandi Acuan (PIC resolution [1c])
  -> Parameter Matrix Data Source (per-sandi bobot [1c])

Report Module
  -> Data Table Module
  -> Notification Module
  -> Confirmation Dialog Module
  -> Role & Permission Module (Multi-Company)
  -> Activity Log (ActivityLogger)
  -> AssessmentFactorResolver (DIRECT_KODE / FORMULA)
  -> Parameter Matrix Profil Risiko (weight values)
  -> Parameter Matrix Data Source (per-sandi bobot [1c])
  -> Worksheet Risk Profile (auto-generate on publish [1c])

Configuration Module (User Mgmt, Role Mgmt)
  -> CRUD Engine Module
  -> Data Table Module
  -> Form Engine Module
  -> Notification Module
  -> Role & Permission Module (Multi-Company)
  -> Activity Log (ActivityLogger)

Activity Log Module
  -> Data Table Module
  -> Role & Permission Module (Multi-Company)

Infrastructure Layer (all modules depend on this)
  -> DB Telemetry Service
  -> Distributed Tracing Service
  -> Middleware Logging
  -> API Client
  -> State Management
  -> File Storage Service
```

---

## 7. Database Entity Overview

### Core Tables (shared infrastructure)

| Table | Purpose | Phase |
|---|---|---|
| `users` | User accounts (NIK, name, email, organization_type, status) | 1 |
| `roles` | Role definitions (name, display_name, status) | 1 |
| `role_permissions` | Permission matrix (role_id, entity_type, actions[], accessible_tabs[], accessible_menus[]) | 1 |
| `user_company_roles` | **Multi-company role mapping** (user_id, company_id, role_id, is_primary). Replaces simple `user_roles`. | 1b |
| `approval_workflow_definitions` | **DB-driven workflow definitions** (entity_type, organization_type, name, is_active) | 1b |
| `approval_workflow_stages` | **DB-driven workflow stages** (workflow_definition_id, stage_order, required_role, allowed_actions, is_final) | 1b |
| `approval_workflow_instances` | Workflow instances (workflow_definition_id, entity_type, entity_id, current_stage_order, status) | 1b |
| `approval_actions` | Audit trail per workflow (workflow_instance_id, stage_order, action, actor_id, actor_company_id, comments) | 1 |
| `approval_notification_templates` | Email notification templates per workflow transition | 1b |
| `drafts` | Draft records (entity_type, entity_id, user_id, name, data_json, created_at, updated_at) | 1 |
| `activity_logs` | Audit log (user_id, role, activity_type, entity_type, entity_id, description, status, timestamp) | 1 |
| `notifications` | In-app notifications (user_id, title, body, link, read, timestamp) | 1 |
| `sessions` | Active sessions for preventing multiple logins | 1 |

### Domain Tables (Phase 1 + 1b + 1c)

| Table | Purpose | Phase |
|---|---|---|
| `companies` | LJK company master data (name, address, phone, is_internal, organization_type, **company_type** [1c]) | 1 |
| `parameter_inheren` | Inherent risk parameters per risk profile | 1 |
| `parameter_inheren_thresholds` | Scoring guideline thresholds (score, min%, max%, guide, **rating** [1c], **mapped_score** [1c]) | 1 |
| `parameter_kpmr` | KPMR parameters per risk profile | 1 |
| `parameter_matrix_profil_risiko` | **Weight values (bobot) for Inheren/KPMR/Composite** per risk type, with effective dates | 1b |
| `parameter_matrix_data_source` | **Per-sandi bobot (weight)** within a risk type. Detail view with LJK breakdown. | 1c |
| `sandi_acuan_pic_mapping` | **Dynamic PIC assignment** per sandi acuan. Supports ALL_LJK, COMPANY_TYPE, INDIVIDUAL_LJK modes. | 1c |
| `datasource_codes` | **Kode sandi registry** with aggregation method (SUM/AVERAGE), PIC mapping, risk type | 1b |
| `assessment_factor_definitions` | **Sandi acuan definitions** with resolution type (DIRECT_KODE/FORMULA) per risk type | 1b |
| `worksheet_source_data` | Source data header (risk_type, month, year, company_id, status). **(Phase 1c)**: values now include petunjuk_pengisian and keterangan fields. | 1 |
| `worksheet_inherent_values` | Inherent data rows per worksheet. **(Phase 1c)**: split into quantitative (numeric) and qualitative (dropdown) sub-types with keterangan. | 1 |
| `worksheet_kpmr_values` | KPMR data rows per worksheet. **(Phase 1c)**: dropdown rating 1-5 with keterangan. | 1 |
| `worksheet_original_values` | Immutable original values | 1 |
| `worksheet_override_values` | Override values (overrides original when present) | 1 |
| `worksheet_consolidated` | Consolidated view data. **(Phase 1c)**: includes sandi_acuan column, value+keterangan display. | 1 |
| `worksheet_risk_profile` | **Risk profile header** (period, status). **(Phase 1c - RESTRUCTURED)**: batch-generated for all 12 risks. Supports draft delete, re-calculate. | 1 |
| `worksheet_risk_profile_scores` | **Per-risk scoring data** (before/after adjustment for Inherent, KPMR, Komposit, Final Rating). | 1c |
| `worksheet_risk_profile_adjustments` | **Score & Rating adjustments** for Inherent, KPMR, Komposit (new), Final Rating (new). Only reflected in After Adjustment table. | 1c |
| `reports_profil_risiko` | Generated integrated risk profile reports. **(Phase 1c)**: auto-generated on Worksheet Risk Profile publish. | 1 |
| `report_adjustments` | Rating adjustments on reports. **(Phase 1c)**: adjustments now happen upstream in Worksheet Risk Profile. | 1 |

### Observability Tables (Phase 1b)

| Table | Purpose | Phase |
|---|---|---|
| `db_telemetry_metrics` | Database performance metrics (query time, connections, locks, slow queries) | 1b |
| `request_traces` | Distributed tracing records (trace_id, span_id, parent_span_id, service, operation, duration) | 1b |
| `middleware_logs` | HTTP request/response logs (method, path, status, user_id, request_body_hash, duration, timestamp) | 1b |

### Future Domain Tables (Phases 2-4)

| Table | Purpose | Phase |
|---|---|---|
| `intragroup_transactions` | Intragroup transaction data | 2 |
| `kpmm_calculations` | KPMM minimum capital requirements | 2 |
| `risk_appetite_indicators` | RART parameters | 3 |
| `risk_tolerance_settings` | Risk tolerance bounds | 3 |
| `stress_test_scenarios` | Stress testing scenarios | 4 |
| `stress_test_results` | Stress testing results per LJK | 4 |
| `bank_risk_profile` | Bank-level risk profiles | 4 |

All tables plug into the same `approval_workflow_definitions/stages/instances`, `drafts`, `activity_logs`, and `notifications` infrastructure.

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
4. Insert approval workflow definition rows in `approval_workflow_definitions` + `approval_workflow_stages` for the new entity type (DB only, no code).
5. Add a new sidebar menu item in the Role & Permission configuration.
6. Done. All core behavior (approval, tabs, search, filter, CRUD, import/export, drafts, notifications, activity logging) works automatically.

### Steps to change an approval workflow (e.g., add Komite stage):

1. Insert a new stage row in `approval_workflow_stages` with the next `stage_order`.
2. Update the previous final stage's `is_final = false` and `on_approve_next_stage` to point to the new stage.
3. Done. Zero code changes, zero deployments.

---

## Appendix: Suggested Directory Structure

```
src/
  core/                              # Core reusable modules
    approval-workflow/
      approval-workflow-engine.service.ts    # DB-driven state machine (Phase 1b)
      approval-status-tracker.service.ts
      approval-action-guard.ts
      workflow-definition-admin.service.ts   # CRUD for workflow definitions (Phase 1b)
      types.ts
    crud-engine/
      crud.service.ts
      entity-validator.service.ts
      soft-delete-handler.service.ts
      action-disable-guard.service.ts        # Conditional action disable (Phase 1c)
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
      ThresholdEditor.tsx                    # Extended: Rating + Score mapping (Phase 1c)
      CompositeRowField.tsx                  # Quantitative/Qualitative composite row (Phase 1c)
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
      draft.service.ts                       # Extended: deleteDraft() (Phase 1c)
      DraftListView.tsx
      DraftDeleteConfirmation.tsx             # Draft deletion popup (Phase 1c)
      types.ts
    role-permission/
      role.service.ts
      company-context-resolver.service.ts   # Multi-company context (Phase 1b)
      company-access-guard.ts               # Company-scoped data access (Phase 1b)
      permission-guard.ts
      RoleBasedRenderer.tsx
      CompanySwitcher.tsx                    # Company selector UI (Phase 1b)
      types.ts

  features/                          # Feature/domain modules
    auth/
      LoginPage.tsx                  # Title: "Financial Services Integrated System" (Phase 1b)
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
      PicAssignmentEditor.tsx        # Radio button PIC mode editor (Phase 1c)
      configs/
        company.config.ts
        inheren.config.ts
        kpmr.config.ts
        matrix-profil-risiko.config.ts      # Bobot weight management (Phase 1b)
        sandi-acuan.config.ts               # PIC assignment management (Phase 1c)
        matrix-data-source.config.ts        # Per-sandi bobot management (Phase 1c)
    worksheet/
      WorksheetModule.tsx            # Generic worksheet page factory
      SteppedFormWizard.tsx
      OriginalValueStore.service.ts
      OverrideValueStore.service.ts
      ConsolidationEngine.service.ts        # SUM/AVERAGE per kode sandi (Phase 1b), dynamic PIC (Phase 1c)
      RiskProfileGenerator.service.ts       # Batch-generate all 12 risks (Phase 1c)
      RiskProfileRecalculator.service.ts    # Per-risk re-calculate (Phase 1c)
      ScoreRatingAdjuster.service.ts        # Extended adjustments: Komposit + Final Rating (Phase 1c)
      PicStatusIndicator.tsx                # PIC completion status per risk (Phase 1c)
      BeforeAfterMatrix.tsx                 # Dual before/after adjustment tables (Phase 1c)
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
      AssessmentFactorResolver.service.ts   # DIRECT_KODE / FORMULA (Phase 1b)
      ReportExportService.ts
      configs/
        profil-risiko-terintegrasi.config.ts
    configuration/
      user-management/
        UserManagementPage.tsx
        AddUserForm.tsx
        EditUserForm.tsx
        UserCompanyRoleEditor.tsx            # Multi-company role assignment (Phase 1b)
        user.service.ts
      role-management/
        RoleManagementPage.tsx
        AddRolePage.tsx
        EditRolePage.tsx
        PermissionMatrixEditor.tsx
        role.service.ts
      workflow-management/                  # Approval workflow admin (Phase 1b)
        WorkflowDefinitionPage.tsx
        WorkflowStageEditor.tsx
        workflow-definition.service.ts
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
    observability/                          # Phase 1b - NEW
      db-telemetry.service.ts              # DB performance monitoring
      tracing.service.ts                   # Distributed tracing (OpenTelemetry)
      tracing.middleware.ts                # Auto-inject trace context
      logging.middleware.ts                # HTTP request/response logging
      types.ts
    config/
      app.config.ts
      routes.config.ts
```

---

## 5.8 Infrastructure Observability Module (Phase 1b - NEW)

**Purpose**: Provides system-wide observability through database telemetry, distributed tracing, and middleware logging. These are cross-cutting concerns that run transparently across all feature modules.

| Component | Responsibility |
|---|---|
| `DbTelemetryService` (Service) | Monitors database performance: query execution time, connection pool usage, lock contention, slow query detection. Writes metrics to `db_telemetry_metrics` table and exposes a dashboard endpoint. |
| `TracingService` (Service) | Implements distributed tracing using OpenTelemetry. Assigns trace IDs and span IDs to every request, propagates context across service boundaries and module calls. Enables end-to-end request tracing from API entry to DB query. |
| `TracingMiddleware` (Middleware) | Automatically injects trace context into every incoming HTTP request and outgoing response. Creates root spans for API endpoints and child spans for internal operations. |
| `LoggingMiddleware` (Middleware) | Logs every HTTP request/response: method, path, status code, duration, user ID, request body hash (not raw body for security). Writes to `middleware_logs` table. Configurable log levels and exclusion patterns (e.g., skip health checks). |

**Integration pattern**:
```
All HTTP requests flow through:
  LoggingMiddleware -> TracingMiddleware -> [Route Handler] -> [Service] -> [DB]
                                                                            |
                                                              DbTelemetryService
                                                              (hooks into query executor)
```

**Configuration**:
```
ObservabilityConfig {
  telemetry: {
    enabled: boolean
    slowQueryThresholdMs: number     // default 1000ms
    metricsRetentionDays: number     // default 30
  }
  tracing: {
    enabled: boolean
    samplingRate: number             // 0.0 to 1.0, default 1.0
    exporterEndpoint?: string        // optional external collector (e.g., Jaeger, Zipkin)
  }
  logging: {
    enabled: boolean
    logLevel: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR'
    excludePaths: string[]           // e.g., ["/health", "/metrics"]
    retentionDays: number            // default 90
  }
}
```

---

## 9. Phase 1b Change Log

Summary of all changes introduced in Phase 1b (FSIS) relative to the original Phase 1 design:

| # | Change | Type | Affected Modules | Section |
|---|---|---|---|---|
| 1 | Approval workflow fully DB-driven (stages, roles, transitions in database tables) | **Redesign** | Approval Workflow Module, all feature modules | 4.1 |
| 2 | Multi-company user model: user can have different roles in different companies | **Redesign** | Role & Permission Module, Configuration Module (User Mgmt), Auth Module | 4.9, 5.1, 5.6 |
| 3 | Per-kode-sandi aggregation logic (SUM vs AVERAGE) via `datasource_codes` table | **Change** | Worksheet Module (ConsolidationEngine) | 5.4 |
| 4 | Sandi acuan for Risiko Asuransi changed from formula to direct kode sandi (300-304) | **Change** | Report Module (AssessmentFactorResolver) | 5.5 |
| 5 | New Parameter Matrix Profil Risiko sub-menu for managing weight values (bobot) | **New Feature** | Parameter Module | 5.3 |
| 6 | New kode sandi 300-304 for insurance risk ratios with AVERAGE aggregation | **New Feature** | Worksheet Module, datasource_codes table | 5.4 |
| 7 | PIC name changes for Risiko Imbal Hasil (kode 177-184) and Risiko Asuransi (kode 28, 196, 126-131) | **Data Change** | datasource_codes table (PIC mapping) | 5.4 |
| 8 | DB Telemetry for database performance monitoring | **New Feature** | Infrastructure Layer | 5.8 |
| 9 | Distributed Tracing for cross-module process tracking | **New Feature** | Infrastructure Layer | 5.8 |
| 10 | Middleware Logging for HTTP request/response audit | **New Feature** | Infrastructure Layer | 5.8 |
| 11 | Login page renamed to "Financial Services Integrated System (FSIS)" | **Branding** | Auth Module (LoginPage) | 5.1 |
| 12 | LJK entity list updated to 12 entities (includes international: Sinarmas Insurance S.A) | **Data Change** | companies table | 7 |

### New Database Tables (Phase 1b)

| Table | Purpose |
|---|---|
| `user_company_roles` | Multi-company role mapping (replaces `user_roles`) |
| `approval_workflow_definitions` | DB-driven workflow definitions |
| `approval_workflow_stages` | DB-driven workflow stages |
| `approval_workflow_instances` | Workflow execution instances (replaces `approval_workflows`) |
| `approval_notification_templates` | Per-workflow notification configs |
| `parameter_matrix_profil_risiko` | Weight values for report score calculations |
| `datasource_codes` | Kode sandi registry with aggregation method and PIC mapping |
| `assessment_factor_definitions` | Sandi acuan with resolution type (DIRECT_KODE/FORMULA) |
| `db_telemetry_metrics` | Database performance metrics |
| `request_traces` | Distributed tracing records |
| `middleware_logs` | HTTP request/response logs |

### New Services/Components (Phase 1b)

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

---

## 10. Phase 1c Change Log

Summary of all changes introduced in Phase 1c relative to Phase 1 + 1b. Phase 1c focuses on completing features for the **December 2025 reporting cycle**.

| # | REQ ID | Change | Type | Affected Modules | Section |
|---|---|---|---|---|---|
| 1 | REQ_001 | Scoring Guideline: add **Rating** column (1-5) and **Score** mapping. 3-step lookup: ratio → threshold → Rating → Score. | **Change** | Parameter Module (ThresholdEditor), Report Module (CompositeScoreCalculator) | 5.3, 5.5 |
| 2 | REQ_002 | Threshold min/max visible to **Checker and Approver** in View mode (previously Maker-only during Edit). | **Change** | Parameter Module, Role & Permission Module | 5.3, 4.9 |
| 3 | REQ_003 | **Data Source Inherent UI overhaul**: no default "0.00", mandatory validation, split into Kuantitatif (numeric) and Kualitatif (dropdown 1-5/1-2). New composite row pattern: Value + Petunjuk Pengisian + Keterangan. | **Redesign** | Worksheet Module, Form Engine (CompositeRowField) | 5.4, 4.4 |
| 4 | REQ_004 | **Data Source KPMR**: new sandi mapping, dropdown rating 1-5 with Keterangan. | **Change** | Worksheet Module | 5.4 |
| 5 | REQ_005 | **Consolidated UI**: add Sandi Acuan column, display Value + Keterangan with line break. | **Change** | Worksheet Module | 5.4 |
| 6 | REQ_006 | **Consolidated dynamic PIC**: auto-includes new PIC LJK companies from Parameter Sandi Acuan. | **Change** | Worksheet Module (ConsolidationEngine) | 5.4 |
| 7 | REQ_007 | **Download Excel** for Consolidated Inherent & KPMR. | **New Feature** | Worksheet Module, Import/Export Engine | 5.4, 4.5 |
| 8 | REQ_008 | **Formula change**: Risk Profile Inherent calculation updated per "Risk Profile Revamp" sheet. | **Change** | Worksheet Module, Report Module | 5.4, 5.5 |
| 9 | REQ_009 | **Formula change**: Risk Profile KPMR calculation updated per "KPMR Penilaian" sheet. | **Change** | Worksheet Module, Report Module | 5.4, 5.5 |
| 10 | REQ_010 | **Remove PIC validation**: Worksheet Risk Profile can now be created even if not all PIC LJK have published Data Source. | **Change** | Worksheet Module | 5.4 |
| 11 | REQ_011 | **Worksheet Risk Profile lifecycle redesign**: auto-generate all 12 risks at once, save as draft, delete draft, re-calculate, submit → approval → publish → auto-generate report. Before/After Adjustment matrix tables. | **Major Redesign** | Worksheet Module, Report Module | 5.4, 5.5 |
| 12 | REQ_012 | **Delete Draft** for Worksheet Risk Profile (MLERM Maker only). | **New Feature** | Draft Management Module, Worksheet Module | 4.8, 5.4 |
| 13 | REQ_013 | **Re-Calculate per risk** (or "Semua Risiko" for all 12). Button renamed to "+ Add New/Re-Calculate". | **New Feature** | Worksheet Module (RiskProfileRecalculator) | 5.4 |
| 14 | REQ_014 | **Extended Score & Rating Adjustment**: now covers Komposit (new) + Final Rating Profil Risiko LJK (new). Changes only in After Adjustment table. | **Change** | Worksheet Module (ScoreRatingAdjuster) | 5.4 |
| 15 | REQ_015 | **PIC Status Indicator** per risk: Success/In-progress with popup showing missing LJK. | **New Feature** | Worksheet Module (PicStatusIndicator) | 5.4 |
| 16 | REQ_016 | **Upload Data Source via Excel** for all risk types. | **New Feature** | Worksheet Module, Import/Export Engine | 5.4, 4.5 |
| 17 | REQ_017 | **Download template** for Data Source upload. | **New Feature** | Worksheet Module, Import/Export Engine | 5.4, 4.5 |
| 18 | REQ_018 | **New Parameter Sandi Acuan** sub-menu: PIC assignment per sandi acuan with 3 modes (All LJK, Company Type, Individual LJK). | **New Feature** | Parameter Module | 5.3 |
| 19 | REQ_019 | **New Parameter Matrix - Data Source** sub-tab: per-sandi bobot management within a risk type. | **New Feature** | Parameter Module | 5.3 |
| 20 | REQ_020 | **Rename** button "Draft" → "Save as draft" in Worksheet Data Source. | **UI Change** | Draft Management Module | 4.8 |
| 21 | REQ_021 | **Disable delete** for published Worksheet Data Source (all LJK). | **Change** | CRUD Engine (ActionDisableGuard) | 4.2 |

### New Database Tables (Phase 1c)

| Table | Purpose |
|---|---|
| `sandi_acuan_pic_mapping` | Dynamic PIC assignment per sandi acuan (ALL_LJK / COMPANY_TYPE / INDIVIDUAL_LJK) |
| `parameter_matrix_data_source` | Per-sandi bobot (weight) within a risk type |
| `worksheet_risk_profile_scores` | Per-risk scoring data (before/after adjustment for Inherent, KPMR, Komposit, Final Rating) |
| `worksheet_risk_profile_adjustments` | Score & Rating adjustments for all 4 dimensions |

### Updated Tables (Phase 1c)

| Table | Changes |
|---|---|
| `companies` | Added `company_type` column (used by Parameter Sandi Acuan Company Type filter) |
| `parameter_inheren_thresholds` | Added `rating` (1-5) and `mapped_score` columns for 3-step scoring pipeline |
| `worksheet_source_data` | Values now include `petunjuk_pengisian` and `keterangan` fields |
| `worksheet_inherent_values` | Split into quantitative (numeric) and qualitative (dropdown) sub-types with `keterangan` |
| `worksheet_kpmr_values` | Dropdown rating 1-5 with `keterangan` |
| `worksheet_consolidated` | Added `sandi_acuan` column, value+keterangan display |
| `worksheet_risk_profile` | Restructured: batch-generated for all 12 risks, supports draft delete, re-calculate |

### New Services/Components (Phase 1c)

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

### Future Enhancements (noted in PRD, out of Phase 1c scope)

| # | Enhancement | Impact |
|---|---|---|
| 1 | Activate/deactivate sandi acuan via UI | Parameter Module extension |
| 2 | Threshold rounding (2 decimal) to prevent overlap | Parameter Inheren ThresholdEditor |
| 3 | Threshold formula operators (<= , < , >= , >) | Parameter Inheren ThresholdEditor |
| 4 | Audit trail / approval notes | Approval Workflow Module |
| 5 | Parameterized Company Type CRUD | Parameter Company extension, new `company_types` table |
| 6 | Auto-save draft (every 2 min) | Draft Management Module (DraftAutoSave) |
| 7 | Save as draft + auto-save for all input features | Draft Management Module extension |
| 8 | "Back" button navigation for multi-page features | Application Shell / Router |
| 9 | Role & Workflow fix for edit/delete across LJK entities | Role & Permission Module, Approval Workflow Module |
| 10 | Version history for Worksheet Risk Profile | New `worksheet_risk_profile_versions` table, version browser UI |
