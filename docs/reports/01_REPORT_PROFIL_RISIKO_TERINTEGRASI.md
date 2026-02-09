# Report Module: Laporan Profil Risiko Terintegrasi

## Phase: 1 + 1b (Updated)

---

## 1. Report Overview

### 1.1 Purpose
The **Laporan Profil Risiko Terintegrasi** (Integrated Risk Profile Report) is the primary deliverable of the FSIS (Financial Services Integrated System). It consolidates inherent risk scores and KPMR (Kualitas Penerapan Manajemen Risiko) scores from all Lembaga Jasa Keuangan (LJK) entities within the Konglomerasi Keuangan Sinar Mas into a single integrated risk profile report for submission to OJK (Otoritas Jasa Keuangan).

### 1.2 Regulatory Basis
- **POJK No.17/POJK.03/2014** - Penerapan Manajemen Risiko Terintegrasi Bagi Konglomerasi Keuangan
- **SEOJK No.14/SEOJK.03/2015** - Penerapan Manajemen Risiko Terintegrasi Bagi Konglomerasi Keuangan
- **POJK No.18/POJK.03/2016** - Penerapan Manajemen Risiko Bagi Bank Umum

### 1.3 User Audience
| Role | Access Level |
|---|---|
| Maker (LJK PIC) | View report for their assigned company/companies only (Phase 1b: multi-company context), cannot adjust ratings |
| Checker (MLERM Reviewer) | View report, can override values, can adjust ratings. **Note: Checker stage may not exist for LJK 2-stage workflows (Phase 1b).** |
| Approver (MLERM Approver) | View report, can adjust ratings, final approval |
| IT UM / IT Product Support | No access to report menu |

---

## 2. Data Flow & Computation

### 2.1 Data Source Chain

```
Parameter Setup (one-time)          Periodic Data Input
========================           ====================
                                   
Parameter Company                  Worksheet Source Data
  -> List of LJK entities           -> Per LJK, per risk type
                                     -> Per reporting period (month/year)
Parameter Inheren                    -> Inherent risk scores
  -> Risk profiles                   -> KPMR scores
  -> Scoring guidelines
  -> Thresholds (score, min%, max%)
  -> Bobot (weight) per indicator
                                   
Parameter KPMR                     Worksheet Consolidated
  -> Bobot (weight) per indicator    -> System-generated from
                                       approved source data
         |                                    |
         v                                    v
    +------------------------------------------+
    |     COMPOSITE SCORE CALCULATION          |
    |                                          |
    |  Composite = (Inherent * KPMR) / 2       |
    |                                          |
    +------------------------------------------+
                      |
                      v
         Laporan Profil Risiko Terintegrasi
```

### 2.2 Composite Score Formula

```
Composite Score (per risk type, per LJK) = (Inherent Score x Inherent Weight + KPMR Score x KPMR Weight)
```

Where:
- **Inherent Score** = Weighted sum of inherent risk indicators for the specific risk type
- **KPMR Score** = Weighted sum of KPMR indicators for the specific risk type
- **Weights (Bobot)** for individual indicators are defined in Parameter Inheren and Parameter KPMR respectively
- **Inherent Weight / KPMR Weight** = Read from `parameter_matrix_profil_risiko` table (Phase 1b). Previously hardcoded as `/ 2` (equal 50/50 split). Now dynamically configurable per risk type via the Parameter Matrix Profil Risiko sub-menu.

### 2.3 Original vs Override Value Logic

The report uses a **dual-table architecture** for data integrity:

| Layer | Table | Mutability | Description |
|---|---|---|---|
| Original (OG) | `worksheet_original_values` | **Immutable** after first save | The first-submitted values by Maker. Cannot be edited or overwritten. |
| Override | `worksheet_override_values` | Mutable | Corrections/adjustments made by Maker, Checker, or via rating adjustment. Stored in a separate table. |

**Resolution rule**: If an override value exists for a given cell, it takes precedence. Otherwise, the original value is used.

```
effective_value(risk_type, indicator, ljk) =
  IF override_value EXISTS
    THEN override_value
    ELSE original_value
```

### 2.4 Risk Types Covered

The following 10 risk types are assessed (based on OJK regulation, updated Phase 1b):

| No | Risk Type (Tipe Risiko) | Category | Phase |
|---|---|---|---|
| 1 | Risiko Kredit | Financial Risk | 1 |
| 2 | Risiko Pasar | Financial Risk | 1 |
| 3 | Risiko Likuiditas | Financial Risk | 1 |
| 4 | Risiko Operasional | Non-Financial Risk | 1 |
| 5 | Risiko Hukum | Non-Financial Risk | 1 |
| 6 | Risiko Kepatuhan | Non-Financial Risk | 1 |
| 7 | Risiko Stratejik | Non-Financial Risk | 1 |
| 8 | Risiko Reputasi | Non-Financial Risk | 1 |
| 9 | Risiko Imbal Hasil | Financial Risk (Islamic Banking) | 1b |
| 10 | Risiko Asuransi | Financial Risk (Insurance) | 1b |

---

## 3. Report Pages & User Stories

### 3.1 Report Summary Page (List View)

**Route**: `/report/profil-risiko-terintegrasi`

**Access**: Via sidebar -> Report -> Profil Risiko Terintegrasi

**UI Description**: A summary table listing all generated report periods.

| Column | Description |
|---|---|
| Profil Risiko | Risk type name |
| Month and Year | Reporting period |
| Status | Report status (Draft / Submitted / Approved) |

**Acceptance Criteria**:
- **AC 1** - Access via sidebar: User clicks Report menu -> Profil Risiko Terintegrasi submenu -> directed to summary page
- Search bar for filtering by risk type name
- Status filter dropdown (Published, Status Approval, Need Action, Draft)

### 3.2 Report Overview Page

**Route**: `/report/profil-risiko-terintegrasi/:id/overview`

**UI Description**: High-level summary showing all risk types with their consolidated scores for a specific reporting period.

**Acceptance Criteria**:
- **AC 2a** - Show Report Overview: User clicks a row in the summary table -> directed to the overview page
- Displays a consolidated table with:
  - All 8 risk types as rows
  - Columns: Risk Type, Inherent Score (Consolidated), KPMR Score (Consolidated), Composite Score, Rating
  - Per-LJK breakdown available via expand/drill-down

**Data displayed**:
```
+------------------+----------+-------+-----------+--------+
| Tipe Risiko      | Inherent | KPMR  | Komposit  | Rating |
+------------------+----------+-------+-----------+--------+
| Risiko Kredit    |   2.45   | 2.10  |   2.28    | Low    |
| Risiko Pasar     |   3.10   | 2.80  |   2.95    | Low-Mod|
| Risiko Likuiditas|   2.80   | 2.50  |   2.65    | Low-Mod|
| ...              |   ...    | ...   |   ...     | ...    |
+------------------+----------+-------+-----------+--------+
| TOTAL TERINTEGRASI|  2.75   | 2.55  |   2.65    | Low-Mod|
+------------------+----------+-------+-----------+--------+
```

### 3.3 Report Detail Page

**Route**: `/report/profil-risiko-terintegrasi/:id/detail/:riskType`

**UI Description**: Detailed breakdown for a specific risk type, showing per-LJK scores and per-indicator scores.

**Acceptance Criteria**:
- **AC 2b** - Show Report Detail: User clicks a row in the overview -> directed to the detail page
- Shows per-LJK inherent and KPMR scores
- Shows per-indicator breakdown with weights
- Shows original values vs override values (if any)
- Expandable cards for sub-category details

**Data displayed**:
```
Risiko Kredit - Detail
+------------------------+----------+-------+------+-----------+--------+
| LJK                    | Inherent | Bobot | KPMR | Komposit  | Rating |
+------------------------+----------+-------+------+-----------+--------+
| Bank Sinarmas          |   2.50   | 40%   | 2.20 |   2.35    | Low    |
| Sinarmas Sekuritas     |   2.30   | 15%   | 2.00 |   2.15    | Low    |
| Sinarmas MSIG Life     |   2.60   | 20%   | 2.10 |   2.35    | Low    |
| ... (13+ LJK)          |   ...    | ...   | ...  |   ...     | ...    |
+------------------------+----------+-------+------+-----------+--------+
| WEIGHTED TOTAL         |   2.45   |  -    | 2.10 |   2.28    | Low    |
+------------------------+----------+-------+------+-----------+--------+

Indicator Breakdown:
+---------------------------+-------+-------+--------+
| Indicator                 | Score | Bobot | Wtd    |
+---------------------------+-------+-------+--------+
| Komposisi portofolio      | 2     | 10%   | 0.20   |
| Kualitas penyediaan dana  | 3     | 15%   | 0.45   |
| ...                       | ...   | ...   | ...    |
+---------------------------+-------+-------+--------+
```

### 3.4 Rating Adjustment

**Trigger**: User clicks "Add Adjustment" button on the Report Detail page.

**Acceptance Criteria**:
- **AC 2c** - Pop-up Confirmation Adjust the Rating:
  - Given: User is on the Report Detail page
  - When: User clicks "Add Adjustment"
  - Then: A pop-up dialog appears with fields to adjust the rating (new score, justification text)
- **AC 2d** - Notification Adjust Rating Submission Success:
  - Given: User confirms the adjustment
  - When: Adjustment is submitted successfully
  - Then: System displays success notification
  - The adjusted value is stored in `report_adjustments` table (does NOT modify the original or override worksheet values)

---

## 4. Report Generation Logic

### 4.1 Trigger
The report is generated/refreshed when:
1. All worksheet source data for all LJK for a given reporting period are in **Approved** status.
2. A manual "Generate Report" action is triggered by an authorized user (Checker/Approver).

### 4.2 Consolidation Steps

```
Step 1: Gather Approved Source Data
  - For each LJK with status = APPROVED
  - For the selected reporting period (month/year)
  - Resolve effective values (override > original)

Step 2: Apply Parameter Weights
  - For each risk type:
    - For each indicator:
      weighted_inherent[indicator] = effective_inherent_score[indicator] * bobot_inheren[indicator]
      weighted_kpmr[indicator] = effective_kpmr_score[indicator] * bobot_kpmr[indicator]

Step 3: Aggregate Per LJK (Phase 1b: per-kode-sandi aggregation)
  - For each kode_sandi:
    - config = lookup aggregation_method from datasource_codes table
    - if config.aggregation_method == 'SUM': aggregate = SUM(values across applicable LJK)
    - if config.aggregation_method == 'AVERAGE': aggregate = AVG(values across applicable LJK)
  - inherent_total[ljk][risk_type] = SUM(weighted_inherent[indicator]) for all indicators in risk_type
  - kpmr_total[ljk][risk_type] = SUM(weighted_kpmr[indicator]) for all indicators in risk_type
  - NOTE: Risiko Asuransi kode sandi 300-304 use AVERAGE aggregation (Phase 1b)

Step 4: Calculate Composite (Phase 1b: dynamic weights from parameter_matrix_profil_risiko)
  - matrix = SELECT inherent_weight, kpmr_weight FROM parameter_matrix_profil_risiko
             WHERE risk_type = current_risk_type AND effective_until IS NULL
  - composite[ljk][risk_type] = (inherent_total * matrix.inherent_weight) + (kpmr_total * matrix.kpmr_weight)

Step 5: Apply Rating
  - Map composite score to rating using threshold parameters:
    Score 1      -> "Low"
    Score 2      -> "Low to Moderate"
    Score 3      -> "Moderate"
    Score 4      -> "Moderate to High"
    Score 5      -> "High"
  (Exact thresholds defined in Parameter Inheren scoring guidelines)

Step 5b: Resolve Assessment Factors for Risiko Asuransi (Phase 1b)
  - For each assessment factor (1.1, 1.2.1, 1.2.2, 1.3, 1.4):
    - def = SELECT * FROM assessment_factor_definitions WHERE risk_type = 'Risiko Asuransi'
    - if def.resolution_type == 'DIRECT_KODE': value = worksheet_values[def.direct_kode_sandi]
    - if def.resolution_type == 'FORMULA': value = evaluate(def.formula_expression)
  - Sandi acuan mapping (Phase 1b):
    - Factor 1.1 (Rasio Cadangan Teknis/Premi Neto) -> kode 300 (was (126/127)*999)
    - Factor 1.2.1 (Rasio Klaim Bruto/Premi Bruto) -> kode 301 (was (128/028)*999)
    - Factor 1.2.2 (Rasio Klaim Neto/Premi Neto) -> kode 302 (was (129/127)*999)
    - Factor 1.3 (Rasio Premi Neto/Modal Sendiri) -> kode 303 (was (127/041)*999)
    - Factor 1.4 (Rasio Pembatalan Polis) -> kode 304 (was (130/131)*999)

Step 6: Consolidate Across LJK
  - For each risk_type:
    integrated_inherent[risk_type] = WEIGHTED_AVG(inherent_total[ljk][risk_type], weight=ljk_bobot)
    integrated_kpmr[risk_type] = WEIGHTED_AVG(kpmr_total[ljk][risk_type], weight=ljk_bobot)
    integrated_composite[risk_type] = (integrated_inherent * integrated_kpmr) / 2

Step 7: Apply Adjustments
  - If report_adjustments exist for any cell, apply them on top of calculated values
```

### 4.3 Rating Mapping Table

| Composite Score Range | Rating | Level |
|---|---|---|
| 1.00 - 1.80 | 1 - Low | Risk is well-managed |
| 1.81 - 2.60 | 2 - Low to Moderate | Risk is adequately managed |
| 2.61 - 3.40 | 3 - Moderate | Some concerns exist |
| 3.41 - 4.20 | 4 - Moderate to High | Significant risk concerns |
| 4.21 - 5.00 | 5 - High | Critical risk level |

*Note: Exact threshold boundaries are configurable via Parameter Inheren scoring guidelines.*

---

## 5. Report Export

### 5.1 Export Format
- **Excel (.xlsx)** - Primary format for OJK submission
- **PDF** - For internal archival and distribution

### 5.2 Excel Export Structure
The exported Excel file follows OJK's standard format (Kertas Kerja):

| Sheet | Content |
|---|---|
| Sheet 1: Summary | Overall integrated risk profile with all 8 risk types |
| Sheet 2: Per Risk Type | One section per risk type with per-LJK breakdown |
| Sheet 3: Indicator Detail | Full indicator-level detail with weights and scores |
| Sheet 4: Adjustments | Log of all rating adjustments with justifications |
| Sheet 5: LJK List | Reference list of all LJK entities included |

---

## 6. Module Components

### 6.1 Services

| Service | Responsibility |
|---|---|
| `ReportGenerationService` | Orchestrates the full report generation pipeline (Steps 1-7). |
| `CompositeScoreCalculator` | Calculates composite score using dynamic weights from `parameter_matrix_profil_risiko` (Phase 1b). |
| `AssessmentFactorResolver` | **(Phase 1b)** Resolves sandi acuan: supports both DIRECT_KODE (new kode 300-304) and FORMULA (legacy) resolution. |
| `RatingMapper` | Maps composite score to rating level using configurable thresholds. |
| `ReportConsolidationService` | Aggregates per-LJK scores into integrated scores using weighted averages. |
| `EffectiveValueResolver` | Resolves the effective value (override > original) for each data cell. |
| `ReportExportService` | Generates Excel/PDF export files. |
| `ReportAdjustmentService` | Manages rating adjustment CRUD with audit trail. |

### 6.2 UI Components

| Component | Description |
|---|---|
| `ReportSummaryPage` | List view of all report periods with search/filter. |
| `ReportOverviewPage` | Consolidated view with all 8 risk types and scores. |
| `ReportDetailPage` | Per-risk-type detail with per-LJK and per-indicator breakdown. |
| `RatingAdjustmentDialog` | Pop-up form for adjusting ratings with justification. |
| `ReportExportButton` | Triggers Excel/PDF export with confirmation dialog. |
| `ScoreComparisonView` | Side-by-side view of Original vs Override vs Adjusted values. |

### 6.3 Database Tables

| Table | Key Columns | Description |
|---|---|---|
| `reports_profil_risiko` | id, period_month, period_year, status, generated_at, generated_by | Report header |
| `report_risk_type_scores` | report_id, risk_type, inherent_score, kpmr_score, composite_score, rating | Per-risk-type consolidated scores |
| `report_ljk_scores` | report_id, risk_type, ljk_id, inherent_score, kpmr_score, composite_score, rating | Per-LJK per-risk-type scores |
| `report_indicator_scores` | report_id, risk_type, ljk_id, indicator_id, inherent_score, kpmr_score, weight, weighted_score | Indicator-level detail |
| `report_adjustments` | id, report_id, risk_type, ljk_id, field, original_value, adjusted_value, justification, adjusted_by, adjusted_at | Adjustment audit trail |

---

## 7. Reusable Core Modules Used

| Core Module | How It's Used |
|---|---|
| Data Table Module | Summary page table with search, filter, pagination |
| Confirmation Dialog Module | Rating adjustment confirmation, export confirmation |
| Notification Module | Success/error toasts for adjustment and export |
| Role & Permission Module (Multi-Company) | Controls who can view reports, adjust ratings, export. **(Phase 1b)** Scoped by user's company context. |
| Activity Logger | Logs report generation, adjustment, and export events |
| Parameter Matrix Profil Risiko | **(Phase 1b)** Provides dynamic Inherent/KPMR weights per risk type |

---

## 8. Integration Points with Other Modules

```
Parameter Module                    Worksheet Module
  |                                   |
  | provides:                         | provides:
  | - risk profiles & indicators      | - approved inherent scores
  | - weights (bobot per indicator)   | - approved KPMR scores
  | - scoring thresholds              | - original & override values
  | - LJK company list               | - reporting period data
  |                                   |
  +----> Report Generation Service <--+
                    |                 |
  Parameter Matrix  |   Assessment    |
  Profil Risiko     |   Factor Defs   |
  (Phase 1b)        |   (Phase 1b)    |
  | provides:       |   | provides:   |
  | - inherent_weight|   | - sandi acuan resolution
  | - kpmr_weight   |   | - DIRECT_KODE / FORMULA
  |                 |   |             |
  +--------> v <----+---+             |
          Profil Risiko Terintegrasi Report
                    |
                    v
          Export Service -> Excel/PDF for OJK
```
