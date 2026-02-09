# Report Module: Laporan Risk Appetite & Risk Tolerance (RART) Monitoring

## Phase: 3

---

## 1. Report Overview

### 1.1 Purpose
The **Laporan RART Monitoring** (Risk Appetite and Risk Tolerance Monitoring Report) tracks and monitors whether the Konglomerasi Keuangan Sinar Mas operates within the risk boundaries approved by the Komite Manajemen Risiko Terintegrasi. 

Risk Appetite defines the **maximum level of risk** the conglomerate is willing to accept in pursuit of its strategic objectives. Risk Tolerance defines the **acceptable variation** around risk targets. This report compares actual risk indicator values against the established appetite and tolerance bands, and flags any breaches.

### 1.2 Regulatory Basis
- **POJK No.17/POJK.03/2014** - Pasal tentang Risk Appetite dan Risk Tolerance dalam Manajemen Risiko Terintegrasi
- **SEOJK No.14/SEOJK.03/2015** - Penetapan Risk Appetite dan Risk Tolerance
- Internal RART framework approved by Komite Manajemen Risiko Terintegrasi

### 1.3 User Audience
| Role | Access Level |
|---|---|
| Maker (MLERM Staff) | Input/update risk indicator actuals, propose new indicators |
| Checker (MLERM Reviewer) | Review indicator values and breach assessments |
| Approver (MLERM Head / Komite) | Approve RART framework, approve breach response plans |
| Komite Manajemen Risiko Terintegrasi | Review and approve RART parameters (via SK Entitas Utama) |

---

## 2. Data Flow & Computation

### 2.1 Data Source Chain

```
RART Parameter Setup                  Periodic Monitoring
(Approved by Komite via SK)           (Monthly/Quarterly)
============================          ====================

Risk Indicators Definition            Actual Value Input
  -> Indicator name                     -> Per indicator
  -> Category                           -> Per LJK
  -> Unit of measurement                -> Per reporting period
  -> Data source                        -> Automated from other reports
                                           or manually input
Risk Appetite Setting
  -> Target value
  -> Appetite boundary (max acceptable)

Risk Tolerance Setting
  -> Tolerance band (upper & lower)
  -> Early warning threshold

         |                                    |
         v                                    v
+-----------------------------------------------------------+
|             RART MONITORING ENGINE                         |
|                                                           |
|  1. Compare actual vs appetite                            |
|  2. Compare actual vs tolerance bands                     |
|  3. Determine breach status                               |
|  4. Calculate trend & direction                           |
|  5. Generate heatmap                                      |
|  6. Trigger alerts for breaches                           |
+-----------------------------------------------------------+
                        |
                        v
            RART Monitoring Report
```

### 2.2 RART Indicator Structure

Each risk indicator has the following configuration:

| Field | Type | Description |
|---|---|---|
| `indicator_id` | UUID | Unique identifier |
| `indicator_name` | String | Name (e.g., "NPL Ratio", "LDR", "CAR") |
| `category` | Enum | Risk category (Credit, Market, Liquidity, Operational, etc.) |
| `unit` | Enum | Percentage (%), Ratio, Amount (Rp), Count |
| `direction` | Enum | LOWER_IS_BETTER or HIGHER_IS_BETTER |
| `data_source` | Enum | MANUAL, AUTO_FROM_PROFIL_RISIKO, AUTO_FROM_KPMM |
| `frequency` | Enum | MONTHLY, QUARTERLY, SEMI_ANNUAL, ANNUAL |
| `applicable_ljk` | FK[] | Which LJK this indicator applies to (all or specific) |

### 2.3 Appetite & Tolerance Bands

```
                    BREACH (Red Zone)
                    ___________________
                   |                   |
- - - - - - - - - | Risk Appetite  ---+--- Appetite Boundary
                   |___________________|
                    TOLERANCE (Yellow Zone)
                    ___________________
                   |                   |
- - - - - - - - - | Upper Tolerance --+--- Early Warning
                   |___________________|
                    NORMAL (Green Zone)
                    ___________________
                   |                   |
                   |   Target Value    |
                   |___________________|
                    NORMAL (Green Zone)
                    ___________________
                   |                   |
- - - - - - - - - | Lower Tolerance --+--- Early Warning
                   |___________________|
                    TOLERANCE (Yellow Zone)
                    ___________________
                   |                   |
- - - - - - - - - | Risk Appetite  ---+--- Appetite Boundary
                   |___________________|
                    BREACH (Red Zone)
```

### 2.4 Breach Status Determination

```
For indicators where LOWER_IS_BETTER (e.g., NPL Ratio):
  GREEN  : actual <= target
  YELLOW : target < actual <= appetite_boundary
  ORANGE : appetite_boundary < actual <= tolerance_upper (early warning)
  RED    : actual > tolerance_upper (breach)

For indicators where HIGHER_IS_BETTER (e.g., CAR):
  GREEN  : actual >= target
  YELLOW : appetite_boundary <= actual < target
  ORANGE : tolerance_lower < actual < appetite_boundary (early warning)
  RED    : actual <= tolerance_lower (breach)
```

### 2.5 Basis for RART Establishment

The RART parameters are determined based on (as stated in PRD Phase 3):

| No | Basis | Description |
|---|---|---|
| 1 | Data Historis | Historical performance data |
| 2 | Rencana & Strategi Bisnis KK | Business plan & strategy of the conglomerate |
| 3 | Ketentuan Regulator | Regulatory requirements and limits |
| 4 | Total Aset KK | Total consolidated assets |
| 5 | Total Modal KK | Total consolidated capital |
| 6 | Benchmarking | Industry benchmarks and peer comparison |

The RART framework is formalized via **SK (Surat Keputusan) Entitas Utama** issued by Bank Sinarmas.

---

## 3. Report Pages & User Stories

### 3.1 RART Dashboard (Heatmap View)

**Route**: `/report/rart-monitoring/dashboard`

**UI Description**: Executive summary showing all risk indicators in a color-coded heatmap.

```
+------------------------------------------------------------------+
|  RART Monitoring Dashboard - Periode: Q4 2024                     |
+------------------------------------------------------------------+
|                                                                    |
|  Risk Indicator Heatmap:                                          |
|  +----------------------------+--------+---------+-------+        |
|  | Indicator                  | Actual | Appetite| Status|        |
|  +----------------------------+--------+---------+-------+        |
|  | NPL Ratio                  | 2.8%   | 5.0%    | GREEN |        |
|  | LDR                        | 88%    | 92%     | GREEN |        |
|  | CAR                        | 12.5%  | 10%     | GREEN |        |
|  | NIM                        | 3.2%   | 3.0%    | GREEN |        |
|  | Operational Loss Ratio     | 1.2%   | 1.0%    | YELLOW|        |
|  | Liquidity Coverage Ratio   | 105%   | 100%    | GREEN |        |
|  | Market Risk VaR            | 45B    | 50B     | GREEN |        |
|  | Compliance Incident Count  | 3      | 2       | ORANGE|        |
|  +----------------------------+--------+---------+-------+        |
|                                                                    |
|  Summary: 6 GREEN | 1 YELLOW | 1 ORANGE | 0 RED                  |
+------------------------------------------------------------------+
```

### 3.2 RART Indicator Setup Page

**Route**: `/parameter/rart-indicators`

**UI Description**: CRUD page for defining and managing risk indicators with appetite/tolerance settings.

**User Story**: As an MLERM Maker, I want to define risk indicators and set their appetite and tolerance boundaries so that breaches can be monitored.

**Form Fields**:
- Indicator Name
- Category (dropdown: Credit, Market, Liquidity, Operational, Legal, Compliance, Strategic, Reputation)
- Unit (dropdown: %, Ratio, Rp, Count)
- Direction (LOWER_IS_BETTER / HIGHER_IS_BETTER)
- Target Value
- Risk Appetite Boundary
- Tolerance Upper Bound
- Tolerance Lower Bound
- Early Warning Threshold
- Data Source (Manual / Auto)
- Frequency (Monthly / Quarterly / etc.)
- Applicable LJK (multi-select)

**Approval**: Indicator setup follows the standard Maker -> Checker -> Approver workflow, with final endorsement via SK Entitas Utama.

### 3.3 RART Actuals Input Page

**Route**: `/worksheet/rart-actuals/:period`

**UI Description**: Form for entering actual values for each indicator per reporting period.

**User Story**: As a Maker, I want to input the actual values for risk indicators so that they can be compared against the appetite and tolerance.

**Auto-population**: Indicators with `data_source = AUTO_FROM_PROFIL_RISIKO` or `AUTO_FROM_KPMM` are pre-filled from the corresponding approved reports.

### 3.4 RART Summary Report Page

**Route**: `/report/rart-monitoring`

**UI Description**: List view of all monitoring periods.

| Column | Description |
|---|---|
| Period | Reporting period (month/quarter/year) |
| Total Indicators | Number of indicators monitored |
| Green | Count in normal zone |
| Yellow | Count in tolerance zone |
| Orange | Count in early warning |
| Red | Count in breach |
| Status | Report status |

### 3.5 RART Detail Report Page

**Route**: `/report/rart-monitoring/:id/detail`

**UI Description**: Full breakdown per indicator with:
- Current actual vs target vs appetite vs tolerance
- Historical trend chart (last 6-12 periods)
- Per-LJK breakdown (if indicator applies to multiple LJK)
- Breach history and response actions taken
- Commentary/narrative from reviewer

**Data displayed per indicator**:
```
+--------------------------------------------------------------+
| NPL Ratio                                    Status: GREEN   |
+--------------------------------------------------------------+
| Target:    3.0%   | Appetite: 5.0%  | Tolerance: 6.0%       |
| Actual:    2.8%   | Previous: 3.1%  | Trend: IMPROVING       |
+--------------------------------------------------------------+
| Per-LJK Breakdown:                                           |
| Bank Sinarmas:      2.5%  (GREEN)                            |
| Sinarmas Sekuritas:  3.2%  (GREEN)                           |
| MSIG Life:          1.8%  (GREEN)                            |
+--------------------------------------------------------------+
| Trend (Last 6 Periods):                                      |
| Q1'24: 3.5% | Q2'24: 3.3% | Q3'24: 3.1% | Q4'24: 2.8%    |
| [=========================================>]                 |
+--------------------------------------------------------------+
```

### 3.6 Breach Response Management Page

**Route**: `/report/rart-monitoring/:id/breach/:indicatorId`

**UI Description**: When an indicator breaches appetite or tolerance, this page captures:
- Root cause analysis
- Response/mitigation plan
- Responsible person
- Target resolution date
- Follow-up status

---

## 4. Module Components

### 4.1 Services

| Service | Responsibility |
|---|---|
| `RartIndicatorService` | CRUD for risk indicator definitions. |
| `RartAppetiteService` | Manages appetite and tolerance boundary settings. |
| `RartActualsService` | CRUD for actual indicator values per period. |
| `RartMonitoringEngine` | Compares actuals vs boundaries, determines breach status. |
| `RartAutoPopulationService` | Pulls data from Profil Risiko and KPMM reports for auto-sourced indicators. |
| `RartTrendService` | Calculates trends and direction (improving/deteriorating/stable). |
| `RartBreachService` | Manages breach records, response plans, and follow-ups. |
| `RartAlertService` | Triggers email/in-app alerts when indicators enter warning or breach zones. |
| `RartHeatmapService` | Generates heatmap data for dashboard visualization. |
| `RartExportService` | Exports monitoring report to Excel/PDF. |

### 4.2 UI Components

| Component | Description |
|---|---|
| `RartDashboard` | Heatmap overview with color-coded indicator cards. |
| `RartIndicatorSetupPage` | CRUD form for indicator definitions with tabs. |
| `RartActualsInputPage` | Input form for actual values (manual + auto-populated). |
| `RartSummaryPage` | List view of monitoring periods with breach counts. |
| `RartDetailPage` | Per-indicator detail with trend chart and per-LJK breakdown. |
| `RartBreachResponseForm` | Form for documenting breach response and mitigation. |
| `IndicatorTrendChart` | Line chart showing indicator values over time with boundary lines. |
| `BreachStatusBadge` | Color-coded badge (Green/Yellow/Orange/Red). |
| `AppetiteToleranceBandEditor` | Visual editor for setting appetite/tolerance ranges. |

### 4.3 Database Tables

| Table | Key Columns | Description |
|---|---|---|
| `rart_indicators` | id, name, category, unit, direction, data_source, frequency, status | Indicator definitions |
| `rart_appetite_settings` | indicator_id, target_value, appetite_boundary, tolerance_upper, tolerance_lower, early_warning, effective_from, sk_reference | Appetite/tolerance configuration |
| `rart_actuals` | indicator_id, period, ljk_id, actual_value, data_source, input_by, status | Actual values per period |
| `rart_monitoring_results` | id, period, indicator_id, ljk_id, actual_value, breach_status, trend_direction | Monitoring calculation results |
| `rart_breach_records` | id, monitoring_result_id, root_cause, response_plan, responsible_person, target_date, follow_up_status | Breach management |
| `rart_sk_documents` | id, sk_number, effective_date, approved_by, document_file | SK Entitas Utama references |

---

## 5. Approval Workflow Notes

The RART module has a **two-tier approval workflow**:

### Tier 1: Standard Workflow (for actuals input and monitoring)
- Maker -> Checker -> Approver (same as other modules)

### Tier 2: Komite Approval (for RART parameter setup/changes)
- Maker -> Checker -> Approver -> **Komite Manajemen Risiko Terintegrasi**
- This is an **additional approval stage** configured via the Approval Workflow Module's extensible stage config
- The Komite approval results in issuance of SK Entitas Utama

```
ApprovalWorkflowConfig (RART Parameters) = {
  entityType: "rart_indicator_setup",
  stages: [
    { name: "checker_review", requiredRole: CHECKER, ... },
    { name: "approver_review", requiredRole: APPROVER, ... },
    { name: "komite_approval", requiredRole: KOMITE, 
      allowedActions: [APPROVE, REJECT],
      nextStageOnApprove: "PUBLISHED",
      nextStageOnReject: "maker_revise",
      requiresDocument: true   // SK Entitas Utama upload
    }
  ]
}
```

---

## 6. Reusable Core Modules Used

| Core Module | How It's Used |
|---|---|
| Approval Workflow Module | Standard workflow for actuals; extended workflow (with Komite stage) for parameter setup |
| CRUD Engine Module | Indicator, appetite, actuals CRUD |
| Data Table Module | Summary pages with tabs, search, filter |
| Form Engine Module | Indicator setup form, actuals input form, breach response form |
| Import/Export Engine Module | Export monitoring report; import actuals from Excel |
| Draft Management Module | Save partial indicator setup or actuals as draft |
| Notification Module | Breach alerts (email + in-app), approval notifications |
| Confirmation Dialog Module | Submit, approve, export confirmations |
| Role & Permission Module | Controls access to setup vs monitoring vs breach management |
| Activity Logger | Logs indicator changes, actuals input, breach responses |

---

## 7. Integration Points

```
Parameter Module (Company)        Profil Risiko Report        KPMM Report
  |                                   |                          |
  | provides:                         | provides:                | provides:
  | - LJK list                        | - Risk scores per LJK    | - CAR ratios
  |                                   | - Composite ratings      | - Capital components
  |                                   |                          |
  +----> RART Monitoring Engine <-----+--------------------------+
                    |
                    v
          RART Monitoring Report
                    |
                    +--> Heatmap Dashboard
                    +--> Breach Alerts
                    +--> Trend Analysis
                    +--> Export for Komite / OJK
```
