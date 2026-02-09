# Report Module: Laporan Kewajiban Penyediaan Modal Minimum (KPMM) Terintegrasi

## Phase: 2

---

## 1. Report Overview

### 1.1 Purpose
The **Laporan KPMM Terintegrasi** (Integrated Minimum Capital Adequacy Requirement Report) calculates and consolidates the capital adequacy ratios across all LJK entities within the Konglomerasi Keuangan Sinar Mas. This report ensures that the conglomerate as a whole maintains sufficient capital to absorb losses, as mandated by OJK.

KPMM measures the ratio of the conglomerate's consolidated capital to its consolidated risk-weighted assets (ATMR - Aktiva Tertimbang Menurut Risiko), ensuring it meets the minimum threshold set by the regulator.

### 1.2 Regulatory Basis
- **POJK No.17/POJK.03/2014** - Penerapan Manajemen Risiko Terintegrasi Bagi Konglomerasi Keuangan
- **SEOJK No.14/SEOJK.03/2015** - Pelaporan KPMM Terintegrasi
- **POJK No.11/POJK.03/2016** - Kewajiban Penyediaan Modal Minimum Bank Umum
- **Basel III** framework (as adopted by OJK for Indonesian banks)

### 1.3 User Audience
| Role | Access Level |
|---|---|
| Maker (LJK PIC) | Input capital and ATMR data for their LJK |
| Checker (MLERM Reviewer) | Review calculations, verify data |
| Approver (MLERM Approver) | Final approval |
| MLERM Division | View consolidated report, export for OJK |

---

## 2. Data Flow & Computation

### 2.1 Data Source Chain

```
Parameter Company              LJK Financial Data Input
(List of all LJK)              (Input by each LJK's Maker)
       |                                |
       v                                v
+----------------------------------------------------------+
|            KPMM CALCULATION ENGINE                        |
|                                                          |
|  Per LJK:                                                |
|    1. Capital components (Tier 1, Tier 2)                |
|    2. Risk-Weighted Assets (ATMR) per risk type          |
|    3. CAR = Total Capital / Total ATMR * 100%            |
|                                                          |
|  Consolidated:                                           |
|    4. Eliminate intragroup capital                        |
|    5. Sum adjusted capital                               |
|    6. Sum adjusted ATMR                                  |
|    7. Integrated CAR = Consolidated Capital / Cons ATMR  |
+----------------------------------------------------------+
                        |
                        v
             Laporan KPMM Terintegrasi
```

### 2.2 Capital Components

#### Tier 1 Capital (Modal Inti)

| No | Component | Description |
|---|---|---|
| 1 | Common Equity Tier 1 (CET1) | Paid-up capital, retained earnings, reserves |
| 1.1 | Modal Disetor | Paid-up share capital |
| 1.2 | Cadangan Tambahan Modal | Additional capital reserves |
| 1.3 | Laba/Rugi | Retained earnings / accumulated losses |
| 1.4 | Kepentingan Non-Pengendali | Non-controlling interests (minority) |
| 1.5 | Faktor Pengurang CET1 | CET1 deductions (goodwill, intangibles, etc.) |
| 2 | Additional Tier 1 (AT1) | Perpetual non-cumulative instruments |

#### Tier 2 Capital (Modal Pelengkap)

| No | Component | Description |
|---|---|---|
| 3.1 | Instrumen Modal T2 | Subordinated debt, hybrid instruments |
| 3.2 | Cadangan Umum PPA | General provision for earning assets |
| 3.3 | Faktor Pengurang T2 | Tier 2 deductions |

### 2.3 Risk-Weighted Assets (ATMR)

| No | ATMR Component | Risk Type |
|---|---|---|
| 1 | ATMR Risiko Kredit | Credit risk |
| 2 | ATMR Risiko Pasar | Market risk |
| 3 | ATMR Risiko Operasional | Operational risk |

### 2.4 KPMM Calculation Formulas

#### Per-LJK Calculation
```
Individual CAR (LJK) = Total Capital / Total ATMR * 100%

Where:
  Total Capital = Tier 1 Capital + Tier 2 Capital
  Tier 1 Capital = CET1 + AT1
  Total ATMR = ATMR_Credit + ATMR_Market + ATMR_Operational
```

#### Integrated (Consolidated) Calculation
```
Step 1: Eliminate Intragroup Capital
  - Remove cross-holdings between LJK entities
  - Eliminate reciprocal capital investments
  - Adjusted_Capital[ljk] = Capital[ljk] - Intragroup_Capital_Deductions[ljk]

Step 2: Consolidate Capital
  Consolidated_CET1 = SUM(Adjusted_CET1[ljk]) for all LJK
  Consolidated_AT1 = SUM(Adjusted_AT1[ljk]) for all LJK
  Consolidated_T2 = SUM(Adjusted_T2[ljk]) for all LJK
  Consolidated_Total_Capital = Consolidated_CET1 + Consolidated_AT1 + Consolidated_T2

Step 3: Consolidate ATMR
  Consolidated_ATMR_Credit = SUM(ATMR_Credit[ljk]) for all LJK
  Consolidated_ATMR_Market = SUM(ATMR_Market[ljk]) for all LJK
  Consolidated_ATMR_Operational = SUM(ATMR_Operational[ljk]) for all LJK
  Consolidated_Total_ATMR = Consolidated_ATMR_Credit + Consolidated_ATMR_Market + Consolidated_ATMR_Operational

Step 4: Calculate Integrated CAR
  Integrated_CAR = Consolidated_Total_Capital / Consolidated_Total_ATMR * 100%

Step 5: Calculate Component Ratios
  CET1_Ratio = Consolidated_CET1 / Consolidated_Total_ATMR * 100%
  Tier1_Ratio = (Consolidated_CET1 + Consolidated_AT1) / Consolidated_Total_ATMR * 100%
```

### 2.5 Regulatory Minimum Thresholds

| Ratio | Minimum Requirement | Description |
|---|---|---|
| CET1 Ratio | 4.5% | Common Equity Tier 1 minimum |
| Tier 1 Ratio | 6.0% | Total Tier 1 minimum |
| Total CAR | 8.0% | Total Capital Adequacy Ratio minimum |
| Capital Conservation Buffer | 2.5% | Additional buffer above minimum |
| Countercyclical Buffer | 0 - 2.5% | Set by OJK based on credit cycle |

*Note: Minimum thresholds are configurable in the system to accommodate regulatory changes.*

---

## 3. Report Pages & User Stories

### 3.1 KPMM Data Input Page

**Route**: `/worksheet/kpmm/:ljkId`

**UI Description**: Multi-section form for each LJK to input their capital and ATMR components.

**User Story**: As a Maker, I want to input my LJK's capital components and risk-weighted assets so that the integrated KPMM can be calculated.

**Form Sections**:

Section 1: Modal Inti (Tier 1)
- CET1 components (paid-up capital, reserves, retained earnings, deductions)
- AT1 components

Section 2: Modal Pelengkap (Tier 2)
- T2 instruments, general provisions, deductions

Section 3: ATMR
- ATMR Risiko Kredit (with sub-categories)
- ATMR Risiko Pasar
- ATMR Risiko Operasional

Section 4: Intragroup Adjustments
- Cross-holdings to be eliminated
- Reciprocal investments

**Actions**: Save as Draft, Submit for Review, Import from CSV/XLSX

### 3.2 KPMM Summary Page

**Route**: `/report/kpmm-terintegrasi`

**UI Description**: Summary table listing KPMM reports by period.

| Column | Description |
|---|---|
| Reporting Period | Month/Year |
| Integrated CAR | Consolidated CAR percentage |
| CET1 Ratio | CET1 ratio percentage |
| Status | Report status |
| Compliance | Compliant / Non-Compliant flag |

**Tabs**: Published, Status Approval, Need Action, Draft

### 3.3 KPMM Report Overview Page

**Route**: `/report/kpmm-terintegrasi/:id/overview`

**UI Description**: Dashboard-style view showing:

```
+-----------------------------------------------------+
|  KPMM Terintegrasi - Periode: Desember 2024          |
+-----------------------------------------------------+
|                                                       |
|  +----------------+  +----------------+  +----------+ |
|  | CET1 Ratio     |  | Tier 1 Ratio   |  | Total CAR| |
|  |    6.8%         |  |    8.2%         |  |  12.5%   | |
|  | Min: 4.5%       |  | Min: 6.0%       |  | Min: 8%  | |
|  | Status: OK      |  | Status: OK      |  | OK       | |
|  +----------------+  +----------------+  +----------+ |
|                                                       |
|  Capital Components:                                  |
|  +------------------------------------------------+  |
|  | Component          | Amount (Rp Juta) | %       |  |
|  +--------------------+------------------+---------+  |
|  | CET1               | 45,000,000       | 68.2%   |  |
|  | AT1                | 5,000,000        | 7.6%    |  |
|  | Tier 2             | 16,000,000       | 24.2%   |  |
|  | Total Capital      | 66,000,000       | 100%    |  |
|  +--------------------+------------------+---------+  |
|                                                       |
|  ATMR Components:                                     |
|  +------------------------------------------------+  |
|  | Component          | Amount (Rp Juta) | %       |  |
|  +--------------------+------------------+---------+  |
|  | ATMR Kredit        | 420,000,000      | 79.2%   |  |
|  | ATMR Pasar         | 50,000,000       | 9.4%    |  |
|  | ATMR Operasional   | 60,000,000       | 11.3%   |  |
|  | Total ATMR         | 530,000,000      | 100%    |  |
|  +--------------------+------------------+---------+  |
+-----------------------------------------------------+
```

### 3.4 KPMM Per-LJK Detail Page

**Route**: `/report/kpmm-terintegrasi/:id/detail`

**UI Description**: Per-LJK breakdown showing each entity's individual capital, ATMR, and CAR:

```
+-------------------------+----------+----------+----------+--------+
| LJK                     | Capital  | ATMR     | CAR      | Status |
|                         | (Rp Jt)  | (Rp Jt)  |          |        |
+-------------------------+----------+----------+----------+--------+
| Bank Sinarmas           | 35,000   | 280,000  | 12.5%    | OK     |
| Sinarmas Sekuritas      | 8,000    | 55,000   | 14.5%    | OK     |
| Sinarmas MSIG Life      | 12,000   | 90,000   | 13.3%    | OK     |
| ...                     | ...      | ...      | ...      | ...    |
+-------------------------+----------+----------+----------+--------+
| Eliminations            | (5,000)  | -        | -        | -      |
+-------------------------+----------+----------+----------+--------+
| CONSOLIDATED            | 66,000   | 530,000  | 12.5%    | OK     |
+-------------------------+----------+----------+----------+--------+
```

### 3.5 Trend Analysis Page

**Route**: `/report/kpmm-terintegrasi/trend`

**UI Description**: Historical CAR trend over multiple reporting periods:
- Line chart showing CET1, Tier 1, and Total CAR over time
- Horizontal line markers for regulatory minimums
- Per-LJK CAR trend (drill-down)

---

## 4. Module Components

### 4.1 Services

| Service | Responsibility |
|---|---|
| `KpmmDataInputService` | CRUD for per-LJK capital and ATMR component data. |
| `KpmmCalculationService` | Computes per-LJK CAR and all sub-ratios. |
| `KpmmConsolidationService` | Eliminates intragroup capital, consolidates across all LJK. |
| `IntragroupEliminationService` | Identifies and removes cross-holdings and reciprocal investments. |
| `ComplianceCheckService` | Compares calculated ratios against regulatory minimums, flags breaches. |
| `KpmmTrendService` | Retrieves historical data for trend analysis. |
| `KpmmExportService` | Generates Excel/PDF export in OJK-mandated format. |

### 4.2 UI Components

| Component | Description |
|---|---|
| `KpmmDataInputForm` | Multi-section form for capital and ATMR input. |
| `KpmmSummaryPage` | List view with tabs and summary metrics. |
| `KpmmOverviewDashboard` | Ratio gauges, capital/ATMR breakdown tables. |
| `KpmmLjkDetailTable` | Per-LJK breakdown with expandable rows. |
| `KpmmTrendChart` | Line chart for historical CAR trend. |
| `ComplianceIndicator` | Visual indicator (green/yellow/red) for regulatory compliance. |
| `EliminationDetailView` | Shows which intragroup items were eliminated during consolidation. |

### 4.3 Database Tables

| Table | Key Columns | Description |
|---|---|---|
| `kpmm_data_entries` | id, ljk_id, period_month, period_year, status | Header per LJK per period |
| `kpmm_capital_components` | entry_id, component_type, tier, amount | Individual capital line items |
| `kpmm_atmr_components` | entry_id, risk_type, amount | ATMR by risk category |
| `kpmm_intragroup_eliminations` | entry_id, counterparty_ljk_id, elimination_type, amount | Items to eliminate |
| `kpmm_reports` | id, period_month, period_year, consolidated_capital, consolidated_atmr, integrated_car, cet1_ratio, tier1_ratio, status | Consolidated report |
| `kpmm_report_ljk_details` | report_id, ljk_id, capital, atmr, car | Per-LJK results in report |

---

## 5. Reusable Core Modules Used

| Core Module | How It's Used |
|---|---|
| Approval Workflow Module | KPMM data submission: Maker -> Checker -> Approver |
| CRUD Engine Module | Capital/ATMR component CRUD |
| Data Table Module | Summary page with tabs, search, filter |
| Form Engine Module | Multi-section input form |
| Import/Export Engine Module | Bulk import financial data; export report |
| Draft Management Module | Save partial input as draft |
| Notification Module | Email on submit/approve/reject; compliance alerts |
| Confirmation Dialog Module | Submit, export confirmations |
| Role & Permission Module | Access control for input, review, approval |
| Activity Logger | Logs all KPMM data changes and report actions |

---

## 6. Integration Points

```
Parameter Module (Company)      Worksheet Module (KPMM Data)
  |                                |
  | provides:                      | provides:
  | - LJK entity list              | - per-LJK capital components
  | - company type/category        | - per-LJK ATMR components
  |                                | - intragroup elimination items
  |                                |
  +----> KPMM Calculation Engine <-+
                    |
                    v
          KPMM Terintegrasi Report
                    |
                    +--> CAR ratios & compliance status
                    +--> Trend analysis
                    +--> Export for OJK

Intragroup Transaction Report
  |
  | provides:
  | - cross-holding data for elimination
  | - intragroup exposure reference
  v
  IntragroupEliminationService
```
