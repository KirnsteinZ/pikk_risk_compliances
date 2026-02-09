# Report Module: Laporan Profil Risiko Terintegrasi

## Phase: 1 + 1b + 1c (Updated)

---

## 1. Report Overview

### 1.1 Purpose
The **Laporan Profil Risiko Terintegrasi** (Integrated Risk Profile Report) is the primary deliverable of the FSIS (Financial Services Integrated System). It consolidates inherent risk scores and KPMR (Kualitas Penerapan Manajemen Risiko) scores from all Lembaga Jasa Keuangan (LJK) entities within the Konglomerasi Keuangan Sinar Mas into a single integrated risk profile report for submission to OJK (Otoritas Jasa Keuangan).

**(Phase 1c)**: The report is now **auto-generated** when a Worksheet Risk Profile is published (REQ_011 step 7). It is no longer manually triggered. The report uses the "After Adjustment" values from the published Worksheet Risk Profile, which already include all 4 dimensions of adjustment (Inherent, KPMR, Komposit, Final Rating).

### 1.2 Regulatory Basis
- **POJK No.17/POJK.03/2014** - Penerapan Manajemen Risiko Terintegrasi Bagi Konglomerasi Keuangan
- **SEOJK No.14/SEOJK.03/2015** - Penerapan Manajemen Risiko Terintegrasi Bagi Konglomerasi Keuangan
- **POJK No.18/POJK.03/2016** - Penerapan Manajemen Risiko Bagi Bank Umum

### 1.3 User Audience
| Role | Access Level |
|---|---|
| Maker (LJK PIC) | View report for their assigned company/companies only (Phase 1b: multi-company context), cannot adjust ratings |
| Checker (MLERM Reviewer) | View report, can override values. **Note: Checker stage may not exist for LJK 2-stage workflows (Phase 1b).** **(Phase 1c)**: Rating adjustments now happen upstream in Worksheet Risk Profile, not in this Report directly. |
| Approver (MLERM Approver) | View report, final approval. **(Phase 1c)**: Rating adjustments moved upstream to Worksheet Risk Profile. |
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
- **(Phase 1c) Per-sandi bobot** = Read from `parameter_matrix_data_source` table. Provides weight at the individual sandi acuan level within a risk type.

### 2.2b Scoring Pipeline (Phase 1c - REQ_001)

The scoring pipeline for Inherent risk now uses a **3-step lookup** instead of the previous 2-step approach:

```
Step 1: Calculate Ratio
  ratio = assessment_factor_value (e.g., 2.94%)

Step 2: Map Ratio to Threshold Range → get Rating
  threshold = SELECT * FROM parameter_inheren_thresholds
              WHERE min_value <= ratio AND ratio < max_value
  rating = threshold.rating  (e.g., Rating = 3)

Step 3: Map Rating to Score
  score = threshold.mapped_score  (e.g., Score = 60)
```

This replaces the previous direct threshold → score mapping. The intermediate Rating (1-5) is now explicitly stored and displayed.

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
| 11 | Risiko Investasi | Financial Risk | 1c |
| 12 | Risiko Transaksi Intragroup | Financial Risk | 1c |

**(Phase 1c)**: All 12 risk types are now batch-generated together when creating a Worksheet Risk Profile (REQ_011).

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

### 3.4 Rating Adjustment (Phase 1c: Moved Upstream)

**(Phase 1c)**: Rating adjustments are now performed in the **Worksheet Risk Profile** module (upstream), not in the Report directly. The Report displays the final adjusted values as read-only.

The adjustment scope has expanded from 2 dimensions to **4 dimensions** (REQ_014):

| Dimension | Phase 1 | Phase 1c |
|---|---|---|
| Inherent Score & Rating | per risk type per LJK | per risk type per LJK (unchanged) |
| KPMR Score & Rating | per risk type per LJK | per risk type per LJK (unchanged) |
| **Komposit Score & Rating** | N/A | **(NEW)** per risk type per LJK |
| **Final Rating Profil Risiko LJK** | N/A | **(NEW)** one rating per LJK across all risks |

Adjustments are made via `ScoreRatingAdjuster` in the Worksheet Risk Profile and are reflected only in the "After Adjustment" table. The "Before Adjustment" table always shows the raw calculated values.

**Previous behavior** (Phase 1): User clicked "Add Adjustment" on Report Detail page → pop-up dialog.
**New behavior** (Phase 1c): Adjustments happen in Worksheet Risk Profile → published values flow to Report automatically.

---

## 4. Report Generation Logic

### 4.1 Trigger

**(Phase 1c - REQ_011 step 7)**: The report is now **auto-generated** when a Worksheet Risk Profile is published. This replaces the previous manual trigger.

Previous triggers (Phase 1, kept as fallback):
1. All worksheet source data for all LJK for a given reporting period are in **Approved** status.
2. A manual "Generate Report" action is triggered by an authorized user (Checker/Approver).

New trigger (Phase 1c):
3. **Worksheet Risk Profile publish event** → System auto-generates the Report using the published "After Adjustment" values.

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

Step 5: Apply Rating (Phase 1c: 3-step scoring pipeline)
  - Phase 1c scoring pipeline:
    Step 5a: ratio = assessment_factor_value
    Step 5b: threshold = lookup from parameter_inheren_thresholds WHERE min <= ratio < max
    Step 5c: rating = threshold.rating (1-5)
    Step 5d: score = threshold.mapped_score
  - Rating labels:
    Rating 1 -> "Low"
    Rating 2 -> "Low to Moderate"
    Rating 3 -> "Moderate"
    Rating 4 -> "Moderate to High"
    Rating 5 -> "High"
  (Thresholds + Rating + mapped_score defined in parameter_inheren_thresholds)

Step 5e: Resolve Assessment Factors for Risiko Asuransi (Phase 1b)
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

Step 7: Apply Adjustments (Phase 1c: 4-dimension from Worksheet Risk Profile)
  - Phase 1c: adjustments come from worksheet_risk_profile_adjustments (upstream)
  - Dimensions: Inherent Score/Rating, KPMR Score/Rating, Komposit Score/Rating (new), Final Rating (new)
  - "Before Adjustment" table = raw calculated values (Steps 1-6)
  - "After Adjustment" table = calculated values + adjustments from Worksheet Risk Profile
  - Legacy: report_adjustments table still used for Phase 1 backward compatibility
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
| `ReportGenerationService` | Orchestrates the full report generation pipeline (Steps 1-7). **(Phase 1c)**: Now triggered automatically on Worksheet Risk Profile publish. Reads "After Adjustment" values from `worksheet_risk_profile_scores` and `worksheet_risk_profile_adjustments`. |
| `CompositeScoreCalculator` | Calculates composite score using dynamic weights from `parameter_matrix_profil_risiko` (Phase 1b). **(Phase 1c)**: Also reads per-sandi bobot from `parameter_matrix_data_source`. Uses 3-step scoring pipeline (ratio -> threshold -> Rating -> Score). |
| `AssessmentFactorResolver` | **(Phase 1b)** Resolves sandi acuan: supports both DIRECT_KODE (new kode 300-304) and FORMULA (legacy) resolution. |
| `RatingMapper` | Maps composite score to rating level using configurable thresholds. **(Phase 1c)**: Now uses `rating` and `mapped_score` columns from `parameter_inheren_thresholds`. |
| `ReportConsolidationService` | Aggregates per-LJK scores into integrated scores using weighted averages. **(Phase 1c)**: Dynamic PIC list from `sandi_acuan_pic_mapping` (no longer static). |
| `EffectiveValueResolver` | Resolves the effective value (override > original) for each data cell. |
| `ReportExportService` | Generates Excel/PDF export files. |
| `ReportAdjustmentService` | Manages rating adjustment CRUD with audit trail. **(Phase 1c)**: Rating adjustments now happen upstream in Worksheet Risk Profile. This service reads from `worksheet_risk_profile_adjustments` for new reports. |

### 6.2 UI Components

| Component | Description |
|---|---|
| `ReportSummaryPage` | List view of all report periods with search/filter. |
| `ReportOverviewPage` | Consolidated view with all 12 risk types (Phase 1c: expanded from 10) and scores. |
| `ReportDetailPage` | Per-risk-type detail with per-LJK and per-indicator breakdown. **(Phase 1c)**: Shows Before/After Adjustment tables with 4-dimension adjustments. |
| `RatingAdjustmentDialog` | **(Phase 1c - Deprecated for new reports)**: Rating adjustments now happen in Worksheet Risk Profile. Kept for backward compatibility with Phase 1 reports. |
| `ReportExportButton` | Triggers Excel/PDF export with confirmation dialog. |
| `ScoreComparisonView` | **(Phase 1c)**: Now shows Before Adjustment vs After Adjustment (4 dimensions: Inherent, KPMR, Komposit, Final Rating). Replaces the previous Original vs Override vs Adjusted view for new reports. |

### 6.3 Database Tables

| Table | Key Columns | Description |
|---|---|---|
| `reports_profil_risiko` | id, period_month, period_year, status, generated_at, generated_by, **source_worksheet_risk_profile_id** [1c] | Report header. **(Phase 1c)**: Links to source Worksheet Risk Profile. |
| `report_risk_type_scores` | report_id, risk_type, inherent_score, kpmr_score, composite_score, rating, **inherent_rating** [1c], **kpmr_rating** [1c], **komposit_rating** [1c], **final_rating** [1c] | Per-risk-type consolidated scores. **(Phase 1c)**: Extended with 4-dimension ratings. |
| `report_ljk_scores` | report_id, risk_type, ljk_id, inherent_score, kpmr_score, composite_score, rating, **before_inherent_score** [1c], **before_kpmr_score** [1c], **before_komposit_score** [1c] | Per-LJK scores. **(Phase 1c)**: Stores both before and after adjustment values. |
| `report_indicator_scores` | report_id, risk_type, ljk_id, indicator_id, inherent_score, kpmr_score, weight, weighted_score | Indicator-level detail |
| `report_adjustments` | id, report_id, risk_type, ljk_id, field, original_value, adjusted_value, justification, adjusted_by, adjusted_at | Adjustment audit trail. **(Phase 1c)**: For new reports, adjustments come from `worksheet_risk_profile_adjustments` upstream. |

---

## 7. Reusable Core Modules Used

| Core Module | How It's Used |
|---|---|
| Data Table Module | Summary page table with search, filter, pagination |
| Confirmation Dialog Module | Export confirmation |
| Notification Module | Success/error toasts for export |
| Role & Permission Module (Multi-Company) | Controls who can view reports, export. **(Phase 1b)** Scoped by user's company context. |
| Activity Logger | Logs report generation and export events |
| Parameter Matrix Profil Risiko | **(Phase 1b)** Provides dynamic Inherent/KPMR weights per risk type |
| Parameter Matrix Data Source | **(Phase 1c)** Provides per-sandi bobot (weight) within a risk type |
| Parameter Sandi Acuan | **(Phase 1c)** Provides dynamic PIC assignment per sandi acuan |
| Worksheet Risk Profile | **(Phase 1c)** Source of truth for report data. Report auto-generated on publish. |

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
  Parameter Matrix  |   Assessment    |   Worksheet Risk Profile (Phase 1c)
  Profil Risiko     |   Factor Defs   |     |
  (Phase 1b)        |   (Phase 1b)    |     | provides:
  | provides:       |   | provides:   |     | - Before/After Adjustment scores
  | - inherent_weight|   | - sandi acuan|    | - 4-dim adjustments (Inherent,
  | - kpmr_weight   |   | - resolution |    |   KPMR, Komposit, Final Rating)
  |                 |   |             |     | - PIC status per risk
  |  Param Matrix   |   |             |     | - Auto-generate trigger on publish
  |  Data Source    |   |             |     |
  |  (Phase 1c)     |   |             |     |
  |  | provides:    |   |             |     |
  |  | - per-sandi  |   |             |     |
  |  |   bobot      |   |             |     |
  |  |              |   |             |     |
  +--+----> v <-----+---+-------------+-----+
          Profil Risiko Terintegrasi Report
                    |
                    v
          Export Service -> Excel/PDF for OJK
```
