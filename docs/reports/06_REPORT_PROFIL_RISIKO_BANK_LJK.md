# Report Module: Laporan Profil Risiko Bank dan LJK

## Phase: 4

---

## 1. Report Overview

### 1.1 Purpose
The **Laporan Profil Risiko Bank dan LJK** (Bank and Financial Institution Risk Profile Report) provides individual entity-level risk profiles for Bank Sinarmas and each LJK within the conglomerate. Unlike the Laporan Profil Risiko Terintegrasi (which consolidates all LJK into one integrated view), this report focuses on the **standalone risk profile of each entity**, using standardized worksheets (Kertas Kerja) based on regulatory indicators.

This enables:
- Individual entity risk monitoring and comparison
- Benchmarking across LJK entities
- Entity-level regulatory reporting
- Identification of weak entities requiring attention

### 1.2 Regulatory Basis
- **POJK No.18/POJK.03/2016** - Penerapan Manajemen Risiko Bagi Bank Umum
- **SEOJK No.14/SEOJK.10/2017** - Penilaian Tingkat Risiko Bank Umum
- Regulator-mandated and internal risk profile indicators for non-bank financial institutions
- Kertas Kerja (worksheets) following OJK-prescribed formats

### 1.3 User Audience
| Role | Access Level |
|---|---|
| Maker (LJK PIC) | Input risk profile data for their own LJK |
| Checker (MLERM Reviewer) | Review individual LJK profiles, cross-entity comparison |
| Approver (MLERM Head) | Approve individual profiles, sign off on consolidated view |
| SKAI (Internal Audit) | View all LJK profiles for audit purposes |

### 1.4 Distinction from Profil Risiko Terintegrasi

| Aspect | Profil Risiko Bank/LJK | Profil Risiko Terintegrasi |
|---|---|---|
| Scope | Individual entity | All entities consolidated |
| Indicators | Entity-type-specific (bank vs insurance vs securities) | Standardized across entity types |
| Regulation | POJK 18/2016 (bank-specific) | POJK 17/2014 (conglomerate) |
| Purpose | Entity-level monitoring | Conglomerate-level OJK reporting |
| Worksheet | Kertas Kerja per entity type | Standardized KK for integration |

---

## 2. Data Flow & Computation

### 2.1 Data Source Chain

```
Entity-Type Indicator Framework        Per-LJK Data Input
(Bank vs Non-Bank indicators)           (Each LJK's Maker)
================================        ====================

Bank Indicators:                        Per-Entity Assessment:
  -> 8 standard risk types                -> Self-assessment scores
  -> Bank-specific sub-indicators         -> Supporting data/evidence
  -> OJK-prescribed weights              -> Quantitative metrics
                                           -> Qualitative assessments
Non-Bank Indicators:
  -> Insurance-specific indicators
  -> Securities-specific indicators
  -> Multifinance-specific indicators

         |                                    |
         v                                    v
+-----------------------------------------------------------+
|        ENTITY RISK PROFILE ENGINE                         |
|                                                           |
|  1. Score each indicator per Kertas Kerja                 |
|  2. Apply entity-type-specific weights                    |
|  3. Calculate per-risk-type composite score               |
|  4. Determine risk rating per entity                      |
|  5. Generate entity risk profile report                   |
|  6. Cross-entity comparison / benchmarking                |
+-----------------------------------------------------------+
                        |
                        v
           Laporan Profil Risiko Bank / LJK
```

### 2.2 Entity Types and Their Indicator Frameworks

The system must support different indicator frameworks based on entity type:

#### 2.2.1 Banking Entity (Bank Sinarmas)

| No | Risk Type | Key Indicators |
|---|---|---|
| 1 | Risiko Kredit | NPL Ratio, Loan Concentration, Collateral Coverage, Provision Adequacy |
| 2 | Risiko Pasar | Trading P&L Volatility, VaR Utilization, Interest Rate Gap, FX Exposure |
| 3 | Risiko Likuiditas | LDR, LCR, NSFR, Funding Concentration, Maturity Mismatch |
| 4 | Risiko Operasional | Operational Loss Ratio, System Downtime, Fraud Incidents, BCP Status |
| 5 | Risiko Hukum | Legal Case Count, Provision for Legal, Compliance with Contract Standards |
| 6 | Risiko Kepatuhan | Regulatory Findings, BMPK Breaches, KYC/AML Compliance |
| 7 | Risiko Stratejik | ROA, ROE, Market Share Trend, Strategic Initiative Completion |
| 8 | Risiko Reputasi | Customer Complaints, Media Coverage Sentiment, Brand Index |

#### 2.2.2 Insurance Entity (e.g., Sinarmas MSIG Life, MSIG General)

| No | Risk Type | Key Indicators |
|---|---|---|
| 1 | Risiko Kredit | Investment Default Rate, Reinsurance Receivable Aging |
| 2 | Risiko Pasar | Investment Portfolio MTM, Duration Mismatch |
| 3 | Risiko Likuiditas | Claims Payment Ratio, Cash Flow Adequacy |
| 4 | Risiko Asuransi | Loss Ratio, Combined Ratio, Reserve Adequacy, Underwriting P&L |
| 5 | Risiko Operasional | Claims Processing Time, System Reliability |
| 6 | Risiko Hukum | Legal Claims, Policy Disputes |
| 7 | Risiko Stratejik | GWP Growth, Market Share, Distribution Effectiveness |
| 8 | Risiko Reputasi | Customer Satisfaction, NPS, Regulatory Actions |

#### 2.2.3 Securities Entity (e.g., Sinarmas Sekuritas)

| No | Risk Type | Key Indicators |
|---|---|---|
| 1 | Risiko Kredit | Margin Loan Default, Counterparty Exposure |
| 2 | Risiko Pasar | Proprietary Trading VaR, Portfolio Volatility |
| 3 | Risiko Likuiditas | MKBD Compliance, Settlement Failure Rate |
| 4 | Risiko Operasional | Trade Error Rate, System Availability, Cybersecurity |
| 5 | Risiko Hukum | Client Disputes, Regulatory Penalties |
| 6 | Risiko Kepatuhan | IDX/OJK Compliance Score, Reporting Timeliness |
| 7 | Risiko Stratejik | Revenue Growth, AUM Growth, Market Position |
| 8 | Risiko Reputasi | Client Retention, Brand Perception |

### 2.3 Assessment Methodology

Each indicator is scored on a 1-5 scale:

| Score | Rating | Description |
|---|---|---|
| 1 | Low | Risk is well controlled, minimal exposure |
| 2 | Low to Moderate | Risk is adequately managed with minor concerns |
| 3 | Moderate | Some risk concerns requiring attention |
| 4 | Moderate to High | Significant risk exposure requiring action |
| 5 | High | Critical risk level requiring immediate action |

Assessment combines:
- **Quantitative assessment** (data-driven metrics mapped to score via thresholds)
- **Qualitative assessment** (expert judgment based on governance, processes, controls)

### 2.4 Scoring Logic

```
Per Indicator:
  If indicator has quantitative_threshold:
    quantitative_score = map_to_score(actual_value, threshold_table)
  If indicator has qualitative_assessment:
    qualitative_score = assessor_input (1-5)
  
  indicator_score = weighted_average(quantitative_score, qualitative_score,
                                     quantitative_weight, qualitative_weight)

Per Risk Type:
  risk_type_score = SUM(indicator_score[i] * indicator_weight[i]) / SUM(indicator_weight[i])

Per Entity Overall:
  inherent_score = SUM(risk_type_score[j] * risk_type_weight[j]) / SUM(risk_type_weight[j])
  kpmr_score = SUM(kpmr_indicator_score[k] * kpmr_weight[k]) / SUM(kpmr_weight[k])
  composite_score = (inherent_score * kpmr_score) / 2
  rating = map_to_rating(composite_score)
```

### 2.5 Cross-Entity Comparison

The system generates a comparison matrix across all LJK:

```
+-------------------------+--------+--------+--------+--------+---------+
| LJK                     | Credit | Market | Liqui- | Opera- | Overall |
|                         | Risk   | Risk   | dity   | tional | Rating  |
+-------------------------+--------+--------+--------+--------+---------+
| Bank Sinarmas           | 2.5    | 3.0    | 2.3    | 2.8    | 2.7 (LM)|
| Sinarmas Sekuritas      | 2.0    | 3.5    | 2.0    | 2.5    | 2.5 (LM)|
| Sinarmas MSIG Life      | 1.8    | 2.5    | 2.0    | 2.2    | 2.1 (LM)|
| MSIG General            | 2.2    | 2.8    | 2.5    | 2.6    | 2.5 (LM)|
| AB Sinar Multifinance   | 3.0    | 2.0    | 3.2    | 2.8    | 2.8 (M) |
| ...                     | ...    | ...    | ...    | ...    | ...     |
+-------------------------+--------+--------+--------+--------+---------+
```

---

## 3. Report Pages & User Stories

### 3.1 Entity Risk Profile Input Page

**Route**: `/worksheet/profil-risiko-entity/:ljkId`

**UI Description**: Kertas Kerja (worksheet) form tailored to the entity type.

**User Story**: As a Maker, I want to fill in the risk profile worksheet for my LJK using the standardized Kertas Kerja format so that my entity's risk profile can be assessed.

**Form Structure** (stepped wizard, similar to Worksheet Source Data):

Step 1: Select Reporting Period & Confirm Entity Type
- Month/Year picker
- Entity type auto-determined from company parameter (Bank/Insurance/Securities/Multifinance)
- Shows applicable indicator framework

Step 2: Inherent Risk Assessment
- Per risk type section
- Per indicator: quantitative metric input + qualitative assessment dropdown (1-5)
- Supporting evidence / attachment upload

Step 3: KPMR Assessment
- Quality of risk management practices per risk type
- Governance, framework, process, reporting adequacy

Step 4: Review & Submit
- Summary of all scores with auto-calculated composites
- Original Table (immutable after first save)
- Override capability (stored separately)
- Submit for approval

**Actions**: Save as Draft, Submit for Review, Import from Excel

### 3.2 Entity Profile Summary Page

**Route**: `/report/profil-risiko-entity`

**UI Description**: List of all entity risk profiles by period.

| Column | Description |
|---|---|
| LJK Name | Entity name |
| Entity Type | Bank / Insurance / Securities / Multifinance |
| Period | Month/Year |
| Inherent Score | Overall inherent risk score |
| KPMR Score | Overall KPMR score |
| Composite | Composite score |
| Rating | Risk rating |
| Status | Report status |

**Tabs**: Published, Status Approval, Need Action, Draft

**Filters**: Entity Type dropdown, Period selector

### 3.3 Entity Profile Detail Page

**Route**: `/report/profil-risiko-entity/:ljkId/:period`

**UI Description**: Full risk profile for a specific entity:

```
+------------------------------------------------------------------+
|  Profil Risiko - Bank Sinarmas | Periode: Desember 2024           |
|  Entity Type: Bank Umum                                           |
+------------------------------------------------------------------+
|                                                                    |
|  Overall Risk Profile:                                            |
|  +------------------+  +------------------+  +------------------+ |
|  | Inherent Score   |  | KPMR Score       |  | Composite Score  | |
|  |    2.8 (Moderate) |  |    2.5 (LM)       |  |    2.65 (LM)     | |
|  +------------------+  +------------------+  +------------------+ |
|                                                                    |
|  Risk Type Breakdown:                                             |
|  +----------------------------+----------+------+---------+------+|
|  | Risk Type                  | Inherent | KPMR | Compos. | Rate ||
|  +----------------------------+----------+------+---------+------+|
|  | Risiko Kredit              | 2.5      | 2.0  | 2.25    | LM   ||
|  | Risiko Pasar               | 3.0      | 2.8  | 2.90    | M    ||
|  | Risiko Likuiditas          | 2.3      | 2.2  | 2.25    | LM   ||
|  | Risiko Operasional         | 2.8      | 2.5  | 2.65    | LM   ||
|  | Risiko Hukum               | 2.0      | 2.0  | 2.00    | LM   ||
|  | Risiko Kepatuhan           | 2.5      | 2.3  | 2.40    | LM   ||
|  | Risiko Stratejik           | 3.2      | 3.0  | 3.10    | M    ||
|  | Risiko Reputasi            | 2.8      | 2.5  | 2.65    | LM   ||
|  +----------------------------+----------+------+---------+------+|
|                                                                    |
|  [Expand to see indicator-level detail per risk type]             |
+------------------------------------------------------------------+
```

### 3.4 Cross-Entity Comparison Page

**Route**: `/report/profil-risiko-entity/comparison`

**UI Description**: Side-by-side comparison of all LJK profiles for a given period:
- Matrix table (LJK rows x Risk Type columns)
- Color-coded cells (Green/Yellow/Orange/Red based on score)
- Sortable by any column
- Filter by entity type

### 3.5 Entity Risk Trend Page

**Route**: `/report/profil-risiko-entity/:ljkId/trend`

**UI Description**: Historical risk profile for a specific entity over time:
- Line chart showing composite score trend over last 6-12 periods
- Per-risk-type trend lines
- Overlay with regulatory threshold
- Direction indicators (improving/stable/deteriorating)

### 3.6 Kertas Kerja Export Page

**Route**: Export triggered from detail page

**UI Description**: Generates the official Kertas Kerja (worksheet) in the OJK-mandated Excel format for each entity type.

---

## 4. Module Components

### 4.1 Services

| Service | Responsibility |
|---|---|
| `EntityProfileService` | CRUD for entity risk profile submissions. |
| `IndicatorFrameworkService` | Manages indicator definitions per entity type (Bank, Insurance, Securities, Multifinance). |
| `QuantitativeAssessmentService` | Maps actual metric values to scores using threshold tables. |
| `QualitativeAssessmentService` | Manages qualitative assessment input and validation. |
| `EntityScoringService` | Calculates per-indicator, per-risk-type, and overall scores with weights. |
| `EntityCompositeCalculator` | Calculates composite = (inherent * kpmr) / 2 per entity. |
| `CrossEntityComparisonService` | Generates comparison matrix across all LJK for a given period. |
| `EntityTrendService` | Retrieves historical profile data for trend analysis. |
| `KertasKerjaExportService` | Generates entity-type-specific Excel exports in OJK format. |
| `EntityRatingMapper` | Maps composite scores to ratings using entity-type-specific thresholds. |

### 4.2 UI Components

| Component | Description |
|---|---|
| `EntityProfileInputWizard` | Stepped form wizard for Kertas Kerja input (adapts to entity type). |
| `EntityProfileSummaryPage` | List view with tabs, search, entity-type filter. |
| `EntityProfileDetailPage` | Full risk breakdown for a single entity. |
| `CrossEntityComparisonTable` | Matrix table with color-coded scores. |
| `EntityTrendChart` | Multi-line chart showing score history. |
| `IndicatorDetailCard` | Expandable card showing per-indicator scores within a risk type. |
| `QuantitativeInputField` | Numeric input with auto-score calculation based on thresholds. |
| `QualitativeAssessmentDropdown` | 1-5 dropdown with description tooltips. |
| `EntityTypeSelector` | Selector that determines which indicator framework to load. |
| `KertasKerjaDownloadButton` | Export button for entity-specific OJK format. |

### 4.3 Database Tables

| Table | Key Columns | Description |
|---|---|---|
| `entity_indicator_frameworks` | id, entity_type, risk_type, indicators_json | Indicator definitions per entity type |
| `entity_indicator_weights` | framework_id, indicator_id, weight | Weights per indicator |
| `entity_profile_submissions` | id, ljk_id, period_month, period_year, entity_type, status | Submission header |
| `entity_inherent_assessments` | submission_id, risk_type, indicator_id, quantitative_value, qualitative_score, weighted_score | Per-indicator inherent assessment |
| `entity_kpmr_assessments` | submission_id, risk_type, indicator_id, score, weighted_score | Per-indicator KPMR assessment |
| `entity_risk_type_scores` | submission_id, risk_type, inherent_score, kpmr_score, composite_score, rating | Per-risk-type aggregate |
| `entity_overall_scores` | submission_id, overall_inherent, overall_kpmr, overall_composite, overall_rating | Entity-level aggregate |
| `entity_profile_originals` | submission_id, indicator_id, original_value | Immutable original values |
| `entity_profile_overrides` | submission_id, indicator_id, override_value, override_by, override_at, reason | Override values |

---

## 5. Entity-Type Configurability

The key design feature of this module is its **entity-type-aware configuration**. The same core components render differently based on the entity type:

```
EntityProfileConfig {
  entityType: 'BANK' | 'INSURANCE' | 'SECURITIES' | 'MULTIFINANCE'
  indicatorFramework: IndicatorFramework    // loaded from entity_indicator_frameworks
  kertasKerjaTemplate: string               // OJK template reference
  specificRiskTypes: string[]               // e.g., insurance adds "Risiko Asuransi"
  quantitativeThresholds: ThresholdSet[]    // entity-specific scoring thresholds
  regulatoryMinimums: {                     // entity-specific regulatory minimums
    car?: number                            // for banks: 8%
    rbc?: number                            // for insurance: 120%
    mkbd?: number                           // for securities: specific MKBD rules
  }
}
```

Adding a new entity type (e.g., a new type of financial institution) requires:
1. Define the indicator framework in `entity_indicator_frameworks`
2. Set weights in `entity_indicator_weights`
3. Configure quantitative thresholds
4. Provide the Kertas Kerja Excel template
5. Register the entity type in the config
6. All core scoring, workflow, and reporting logic works automatically

---

## 6. Reusable Core Modules Used

| Core Module | How It's Used |
|---|---|
| Approval Workflow Module | Entity profile submission: Maker -> Checker -> Approver |
| CRUD Engine Module | Profile submission, indicator assessment CRUD |
| Data Table Module | Summary page with tabs, search, entity-type filter |
| Form Engine Module | Stepped wizard form adapting to entity type |
| Import/Export Engine Module | Import assessment data; export Kertas Kerja |
| Draft Management Module | Save partial Kertas Kerja as draft |
| Notification Module | Email on submit/approve/reject |
| Confirmation Dialog Module | Submit, export confirmations |
| Role & Permission Module | Controls who can input, review, approve, view which LJK |
| Activity Logger | Logs all assessment and report actions |

---

## 7. Integration Points

```
Parameter Module (Company)        Parameter Module (Inheren/KPMR)
  |                                   |
  | provides:                         | provides:
  | - LJK list & entity types         | - shared risk type definitions
  | - company metadata                | - scoring guideline reference
  |                                   |
  +----> Entity Profile Engine <------+
                    |
                    v
          Profil Risiko Bank / LJK Report
                    |
                    +--> Per-entity risk profiles
                    +--> Cross-entity comparison
                    +--> Trend analysis
                    +--> Kertas Kerja export

Profil Risiko Terintegrasi Report
  |
  | consumes (for reference):
  | - entity profiles feed into integrated view
  | - entity-level scores inform consolidation
  v
  ReportConsolidationService

RART Monitoring Report
  |
  | consumes:
  | - entity-level metrics as risk indicators
  v
  RartAutoPopulationService

Stress Testing Report
  |
  | consumes:
  | - pre-stress entity risk profiles as baseline
  v
  StressTestInputService (pre-populates pre-stress position)
```
