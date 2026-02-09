# Report Module: Laporan Stress Testing Terintegrasi

## Phase: 4

---

## 1. Report Overview

### 1.1 Purpose
The **Laporan Stress Testing Terintegrasi** (Integrated Stress Testing Report) simulates the impact of adverse economic scenarios on the financial health of the entire Konglomerasi Keuangan Sinar Mas. Each LJK performs its own stress test under predefined scenarios, and the results are consolidated at the conglomerate level to assess the overall resilience of the group.

Stress testing answers the question: *"If [adverse scenario] occurs, can the conglomerate still meet its minimum capital and risk requirements?"*

### 1.2 Regulatory Basis
- **POJK No.17/POJK.03/2014** - Stress Testing dalam Penerapan Manajemen Risiko Terintegrasi
- **SEOJK No.14/SEOJK.03/2015** - Pelaksanaan Stress Testing Terintegrasi
- **POJK No.18/POJK.03/2016** - Stress Testing untuk Bank Umum
- Internal requirements following SKAI examination findings

### 1.3 User Audience
| Role | Access Level |
|---|---|
| Maker (LJK Risk Staff) | Input stress test results for their LJK under each scenario |
| Checker (MLERM Reviewer) | Review and verify stress test calculations |
| Approver (MLERM Head) | Approve integrated stress test report |
| Komite Manajemen Risiko Terintegrasi | Review scenarios and approve stress testing framework |

### 1.4 Timing
- Scenario review: performed annually, latest by February using December position data
- Scenario proposal submitted to Komite Manajemen Risiko Terintegrasi in Q1 for approval
- Stress testing executed after scenario approval

---

## 2. Data Flow & Computation

### 2.1 Data Source Chain

```
Scenario Definition                 LJK Stress Test Execution
(Approved by Komite)                (Per LJK, per scenario)
============================        ===========================

Scenario Parameters:                Per-LJK Results:
  -> Scenario name & description      -> Impact on capital
  -> Macroeconomic assumptions         -> Impact on ATMR
  -> Risk factor shocks                -> Impact on key ratios
  -> Severity level                    -> Impact on P&L
  -> Applicable risk types             -> Impact on liquidity
                                       -> Remediation actions

         |                                    |
         v                                    v
+-----------------------------------------------------------+
|         STRESS TEST CONSOLIDATION ENGINE                   |
|                                                           |
|  1. Aggregate per-LJK impacts                             |
|  2. Apply intragroup adjustments                          |
|  3. Calculate consolidated post-stress capital             |
|  4. Calculate consolidated post-stress ATMR                |
|  5. Determine post-stress CAR                              |
|  6. Compare vs minimum requirements                        |
|  7. Assess capital buffer adequacy                         |
|  8. Generate scenario comparison                           |
+-----------------------------------------------------------+
                        |
                        v
          Laporan Stress Testing Terintegrasi
```

### 2.2 Scenario Structure

#### Scenario Definition

| Field | Type | Description |
|---|---|---|
| `scenario_id` | UUID | Unique identifier |
| `scenario_name` | String | e.g., "Severe Recession", "Market Crash", "Pandemic" |
| `severity_level` | Enum | MILD, MODERATE, SEVERE |
| `description` | Text | Narrative description of the scenario |
| `base_period` | Date | Reference date (e.g., December 2023 position) |
| `horizon` | Enum | 1_YEAR, 2_YEAR, 3_YEAR |
| `status` | Enum | DRAFT / APPROVED / ACTIVE / ARCHIVED |
| `approved_by_komite` | Boolean | Whether approved by Komite |
| `sk_reference` | String | Reference to SK document |

#### Macroeconomic Assumptions (per scenario)

| No | Parameter | Example (Severe) | Example (Moderate) | Example (Mild) |
|---|---|---|---|---|
| 1 | GDP Growth | -2.0% | +1.0% | +3.0% |
| 2 | Inflation | 8.0% | 5.5% | 4.0% |
| 3 | BI Rate | 8.5% | 6.5% | 5.5% |
| 4 | USD/IDR Exchange Rate | 18,000 | 16,500 | 15,500 |
| 5 | Unemployment Rate | 8.0% | 6.5% | 5.5% |
| 6 | Property Price Index | -15% | -5% | 0% |
| 7 | Stock Market Index (JCI) | -30% | -15% | -5% |
| 8 | Bond Yield Curve Shift | +200 bps | +100 bps | +50 bps |

#### Risk Factor Shocks (per scenario, per risk type)

| Risk Type | Shock Parameter | Example |
|---|---|---|
| Credit Risk | NPL increase | +300 bps |
| Credit Risk | Provision increase | +200 bps |
| Market Risk | Interest rate shift | +200 bps |
| Market Risk | Equity price drop | -30% |
| Market Risk | FX depreciation | -15% |
| Liquidity Risk | Deposit outflow | -20% |
| Liquidity Risk | Credit line drawdown | +30% |
| Operational Risk | Loss event increase | +50% |

### 2.3 Per-LJK Stress Test Results

Each LJK submits results showing the impact of each scenario:

| Field | Description |
|---|---|
| `pre_stress_capital` | Capital before stress |
| `stress_impact_capital` | Capital reduction due to stress |
| `post_stress_capital` | Capital after stress |
| `pre_stress_atmr` | ATMR before stress |
| `stress_impact_atmr` | ATMR change due to stress |
| `post_stress_atmr` | ATMR after stress |
| `pre_stress_car` | CAR before stress |
| `post_stress_car` | CAR after stress |
| `car_change` | Change in CAR (bps) |
| `pre_stress_npl` | NPL ratio before stress |
| `post_stress_npl` | NPL ratio after stress |
| `stress_loss_pnl` | P&L impact (estimated loss) |
| `additional_provision` | Additional provision needed |
| `capital_shortfall` | Capital shortfall vs minimum (if any) |
| `remediation_plan` | Description of remediation actions |

### 2.4 Consolidation Logic

```
Step 1: Collect All Approved LJK Stress Test Results
  - For each LJK with stress test status = APPROVED
  - For the selected scenario

Step 2: Aggregate Capital Impact
  Consolidated_Pre_Stress_Capital = SUM(pre_stress_capital[ljk]) - intragroup_eliminations
  Consolidated_Stress_Impact = SUM(stress_impact_capital[ljk])
  Consolidated_Post_Stress_Capital = Consolidated_Pre_Stress_Capital + Consolidated_Stress_Impact

Step 3: Aggregate ATMR Impact
  Consolidated_Pre_Stress_ATMR = SUM(pre_stress_atmr[ljk])
  Consolidated_Post_Stress_ATMR = SUM(post_stress_atmr[ljk])

Step 4: Calculate Integrated Post-Stress CAR
  Integrated_Post_Stress_CAR = Consolidated_Post_Stress_Capital / Consolidated_Post_Stress_ATMR * 100%

Step 5: Assess Capital Buffer
  Capital_Buffer = Integrated_Post_Stress_CAR - Minimum_CAR_Requirement (8%)
  Buffer_Status:
    ADEQUATE    if Capital_Buffer > 2.5% (conservation buffer)
    MARGINAL    if 0% < Capital_Buffer <= 2.5%
    SHORTFALL   if Capital_Buffer <= 0%

Step 6: Cross-Scenario Comparison
  - Compare post-stress CAR across all scenarios (Mild, Moderate, Severe)
  - Identify which scenario poses the greatest risk
  - Determine resilience rating
```

---

## 3. Report Pages & User Stories

### 3.1 Scenario Management Page

**Route**: `/parameter/stress-test-scenarios`

**UI Description**: CRUD page for defining and managing stress test scenarios.

**User Story**: As an MLERM Maker, I want to define stress testing scenarios with macroeconomic assumptions and risk factor shocks so that LJK entities can execute their stress tests.

**Approval**: Scenario definition requires Komite approval (extended approval workflow).

### 3.2 Stress Test Input Page

**Route**: `/worksheet/stress-test/:scenarioId/:ljkId`

**UI Description**: Multi-section form for each LJK to input their stress test results.

**Form Sections**:

Section 1: Pre-Stress Position
- Capital components (Tier 1, Tier 2)
- ATMR by risk type
- Key ratios (CAR, NPL, LDR, etc.)

Section 2: Stress Impact Assessment
- Impact on credit portfolio (NPL increase, additional provisions)
- Impact on market portfolio (MTM losses, yield changes)
- Impact on liquidity (deposit outflows, funding costs)
- Impact on operational risk (expected losses)
- Total P&L impact

Section 3: Post-Stress Position
- Post-stress capital (auto-calculated: pre-stress + impact)
- Post-stress ATMR (auto-calculated)
- Post-stress CAR (auto-calculated)
- Capital shortfall (auto-calculated vs minimum)

Section 4: Remediation Plan
- Proposed actions if shortfall exists
- Timeline for capital restoration
- Contingency measures

**Actions**: Save as Draft, Submit for Review, Import from Excel

### 3.3 Stress Test Summary Page

**Route**: `/report/stress-testing`

**UI Description**: Summary table listing all stress test reports.

| Column | Description |
|---|---|
| Scenario | Scenario name |
| Severity | Mild / Moderate / Severe |
| Base Period | Reference date |
| LJK Completed | Count of LJK that submitted results |
| Post-Stress CAR | Consolidated post-stress CAR |
| Status | Report status |
| Buffer Status | ADEQUATE / MARGINAL / SHORTFALL |

### 3.4 Stress Test Overview Page

**Route**: `/report/stress-testing/:scenarioId/overview`

**UI Description**: Executive summary dashboard for a specific scenario:

```
+------------------------------------------------------------------+
|  Stress Testing Report - Scenario: Severe Recession               |
|  Base Period: December 2024 | Severity: SEVERE                   |
+------------------------------------------------------------------+
|                                                                    |
|  +------------------+  +------------------+  +------------------+ |
|  | Pre-Stress CAR   |  | Post-Stress CAR  |  | Capital Buffer   | |
|  |    12.5%          |  |    9.2%           |  |    1.2%          | |
|  |                   |  |                   |  | MARGINAL         | |
|  +------------------+  +------------------+  +------------------+ |
|                                                                    |
|  Impact Summary:                                                  |
|  +-----------------------------------------------+               |
|  | Component           | Pre-Stress | Post-Stress |               |
|  +---------------------+------------+-------------+               |
|  | Capital (Rp Juta)   | 66,000,000 | 48,500,000  |               |
|  | ATMR (Rp Juta)      | 530,000,000| 527,000,000 |               |
|  | CAR                 | 12.5%      | 9.2%        |               |
|  | NPL Ratio           | 2.8%       | 5.8%        |               |
|  | P&L Impact          | -          | (17,500,000)|               |
|  | Add. Provision      | -          | 12,000,000  |               |
|  +---------------------+------------+-------------+               |
|                                                                    |
|  Scenario Comparison (all scenarios):                             |
|  +---------------------------------------------+                 |
|  | Scenario     | Post-CAR | Buffer | Status    |                 |
|  +--------------+----------+--------+-----------+                 |
|  | Mild         | 11.8%    | 3.8%   | ADEQUATE  |                 |
|  | Moderate     | 10.5%    | 2.5%   | ADEQUATE  |                 |
|  | Severe       | 9.2%     | 1.2%   | MARGINAL  |                 |
|  +--------------+----------+--------+-----------+                 |
+------------------------------------------------------------------+
```

### 3.5 Per-LJK Stress Test Detail Page

**Route**: `/report/stress-testing/:scenarioId/detail`

**UI Description**: Per-LJK breakdown:

```
+-------------------------+----------+----------+----------+---------+---------+
| LJK                     | Pre-CAR  | Impact   | Post-CAR | Buffer  | Status  |
+-------------------------+----------+----------+----------+---------+---------+
| Bank Sinarmas           | 12.5%    | -3.5%    | 9.0%     | 1.0%    | MARGINAL|
| Sinarmas Sekuritas      | 14.5%    | -2.8%    | 11.7%    | 3.7%    | ADEQUATE|
| Sinarmas MSIG Life      | 13.3%    | -4.1%    | 9.2%     | 1.2%    | MARGINAL|
| ...                     | ...      | ...      | ...      | ...     | ...     |
+-------------------------+----------+----------+----------+---------+---------+
| CONSOLIDATED            | 12.5%    | -3.3%    | 9.2%     | 1.2%    | MARGINAL|
+-------------------------+----------+----------+----------+---------+---------+
```

Expandable rows showing per-LJK detail (credit impact, market impact, liquidity impact, etc.)

### 3.6 Sensitivity Analysis Page

**Route**: `/report/stress-testing/:scenarioId/sensitivity`

**UI Description**: Interactive analysis showing how changes in key assumptions affect the post-stress CAR:
- Slider controls for GDP, inflation, interest rates, etc.
- Real-time recalculation of post-stress metrics
- Identification of the most sensitive risk factors

---

## 4. Module Components

### 4.1 Services

| Service | Responsibility |
|---|---|
| `ScenarioDefinitionService` | CRUD for stress test scenario definitions and parameters. |
| `MacroAssumptionService` | Manages macroeconomic assumption sets per scenario. |
| `RiskFactorShockService` | Manages risk factor shocks per scenario per risk type. |
| `StressTestInputService` | CRUD for per-LJK stress test result submissions. |
| `StressTestCalculationService` | Auto-calculates post-stress positions from pre-stress + impacts. |
| `StressTestConsolidationService` | Aggregates per-LJK results, applies intragroup adjustments. |
| `CapitalBufferAssessmentService` | Evaluates post-stress CAR against minimums, determines buffer status. |
| `ScenarioComparisonService` | Generates cross-scenario comparison tables and rankings. |
| `SensitivityAnalysisService` | Recalculates metrics based on parameter changes for what-if analysis. |
| `StressTestExportService` | Generates Excel/PDF exports. |

### 4.2 UI Components

| Component | Description |
|---|---|
| `ScenarioManagementPage` | CRUD list for scenarios with status management. |
| `MacroAssumptionEditor` | Table editor for macroeconomic parameters per scenario. |
| `StressTestInputForm` | Multi-section input form per LJK per scenario. |
| `StressTestSummaryPage` | List view with tabs and buffer status indicators. |
| `StressTestOverviewDashboard` | Pre vs post comparison, scenario comparison charts. |
| `PerLjkStressDetailTable` | Expandable per-LJK breakdown table. |
| `SensitivitySliderPanel` | Interactive parameter adjustment panel for what-if. |
| `ScenarioComparisonChart` | Bar/line chart comparing post-stress metrics across scenarios. |
| `BufferStatusGauge` | Visual gauge showing capital buffer vs minimum. |
| `RemediationPlanEditor` | Form for documenting and tracking remediation actions. |

### 4.3 Database Tables

| Table | Key Columns | Description |
|---|---|---|
| `stress_test_scenarios` | id, name, severity, description, base_period, horizon, status, sk_reference | Scenario definitions |
| `scenario_macro_assumptions` | scenario_id, parameter_name, value, unit | Macroeconomic assumptions |
| `scenario_risk_shocks` | scenario_id, risk_type, parameter_name, shock_value | Risk factor shocks |
| `stress_test_submissions` | id, scenario_id, ljk_id, status | Per-LJK submission header |
| `stress_test_results` | submission_id, metric_name, pre_stress_value, stress_impact, post_stress_value | Individual result metrics |
| `stress_test_remediation` | submission_id, plan_description, responsible, target_date, status | Remediation plans |
| `stress_test_reports` | id, scenario_id, period, consolidated_pre_car, consolidated_post_car, buffer_status, status | Consolidated report |
| `stress_test_report_ljk` | report_id, ljk_id, pre_car, post_car, buffer_status | Per-LJK in consolidated report |

---

## 5. Reusable Core Modules Used

| Core Module | How It's Used |
|---|---|
| Approval Workflow Module | Scenario approval (extended with Komite stage); LJK submission: Maker -> Checker -> Approver |
| CRUD Engine Module | Scenario, assumption, shock, and result CRUD |
| Data Table Module | Summary pages with tabs, search, filter |
| Form Engine Module | Multi-section stress test input form |
| Import/Export Engine Module | Import stress test data from Excel; export reports |
| Draft Management Module | Save partial stress test input as draft |
| Notification Module | Alerts on scenario approval, submission deadlines, breach notifications |
| Confirmation Dialog Module | Submit, approve, export confirmations |
| Role & Permission Module | Controls scenario management vs input vs review access |
| Activity Logger | Logs all scenario, submission, and report actions |

---

## 6. Integration Points

```
Parameter Module             KPMM Report              Profil Risiko Report
  |                            |                          |
  | provides:                  | provides:                | provides:
  | - LJK entity list          | - Pre-stress capital     | - Pre-stress risk scores
  | - risk type parameters     | - Pre-stress ATMR        | - Pre-stress ratings
  |                            | - Pre-stress CAR         |
  |                            |                          |
  +-----> Stress Test Consolidation Engine <--------------+
                    |
                    v
          Stress Testing Terintegrasi Report
                    |
                    +--> Post-stress CAR & buffer
                    +--> Scenario comparison
                    +--> Sensitivity analysis
                    +--> Remediation plans
                    +--> Export for Komite / OJK

RART Monitoring Report
  |
  | feeds back:
  | - Post-stress ratios as risk indicators
  v
  RartAutoPopulationService
```
