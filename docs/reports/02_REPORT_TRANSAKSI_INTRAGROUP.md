# Report Module: Laporan Transaksi Intragroup

## Phase: 2

---

## 1. Report Overview

### 1.1 Purpose
The **Laporan Transaksi Intragroup** (Intragroup Transaction Report) records and consolidates all financial transactions that occur **between entities** within the Konglomerasi Keuangan Sinar Mas. This report is required by OJK to monitor related-party transactions, ensure arm's-length pricing, and detect potential concentration risks within the conglomerate.

Intragroup transactions include lending, borrowing, placement, investment, insurance, and other financial dealings between LJK entities (e.g., Bank Sinarmas providing a loan to Sinarmas Sekuritas, or Sinarmas MSIG Life purchasing bonds issued by Bank Sinarmas).

### 1.2 Regulatory Basis
- **POJK No.17/POJK.03/2014** - Pasal tentang Transaksi Intra-Grup dalam Penerapan Manajemen Risiko Terintegrasi
- **SEOJK No.14/SEOJK.03/2015** - Ketentuan pelaporan transaksi intra-grup
- Internal policies of Bank Sinarmas as Entitas Utama

### 1.3 User Audience
| Role | Access Level |
|---|---|
| Maker (LJK PIC) | Input intragroup transactions for their LJK |
| Checker (MLERM Reviewer) | Review and verify reported transactions |
| Approver (MLERM Approver) | Final approval before consolidation |
| MLERM Division | View consolidated report, export for OJK |

---

## 2. Data Flow & Computation

### 2.1 Data Source Chain

```
Parameter Company                  Worksheet: Intragroup Transactions
(List of all LJK)                  (Input by each LJK's Maker)
       |                                    |
       v                                    v
+-----------------------------------------------------------+
|          INTRAGROUP CONSOLIDATION ENGINE                   |
|                                                           |
|  1. Pair matching (Counterparty A <-> Counterparty B)     |
|  2. Amount reconciliation                                 |
|  3. Transaction type classification                       |
|  4. Limit checking (if applicable)                        |
|  5. Aggregation by transaction type & LJK pair            |
+-----------------------------------------------------------+
                        |
                        v
           Laporan Transaksi Intragroup
```

### 2.2 Transaction Data Model

Each intragroup transaction record contains:

| Field | Type | Description |
|---|---|---|
| `transaction_id` | UUID | Unique identifier |
| `reporting_period` | Date (Month/Year) | Reporting period |
| `reporting_ljk_id` | FK -> companies | The LJK reporting this transaction |
| `counterparty_ljk_id` | FK -> companies | The other LJK involved |
| `transaction_type` | Enum | Type of transaction (see Section 2.3) |
| `transaction_subtype` | String | Detailed classification |
| `currency` | Enum | IDR, USD, etc. |
| `nominal_amount` | Decimal | Transaction nominal in original currency |
| `nominal_amount_idr` | Decimal | Equivalent in IDR (for consolidation) |
| `outstanding_balance` | Decimal | Outstanding balance as of reporting date |
| `interest_rate` | Decimal | Applicable interest rate (if any) |
| `maturity_date` | Date | Maturity date (if applicable) |
| `terms_conditions` | Text | Key terms & conditions |
| `is_arms_length` | Boolean | Whether transaction is at arm's length pricing |
| `remarks` | Text | Additional notes |
| `status` | Enum | DRAFT / SUBMITTED / CHECKED / APPROVED |

### 2.3 Transaction Types

| No | Transaction Type | Description |
|---|---|---|
| 1 | Penempatan Dana | Fund placement between entities |
| 2 | Pinjaman / Kredit | Lending/borrowing between entities |
| 3 | Investasi / Penyertaan | Equity investment or participation |
| 4 | Pembelian Surat Berharga | Purchase of securities issued by another LJK |
| 5 | Asuransi / Penjaminan | Insurance or guarantee transactions |
| 6 | Jasa Manajemen | Management services |
| 7 | Sewa / Leasing | Lease transactions |
| 8 | Lainnya | Other intragroup transactions |

### 2.4 Consolidation Logic

```
Step 1: Collect All Approved Transactions
  - For each LJK with status = APPROVED
  - For the selected reporting period

Step 2: Pair Matching & Reconciliation
  - Match transactions by (reporting_ljk, counterparty_ljk) pairs
  - Verify: Transaction reported by LJK A with counterparty LJK B
    should have a corresponding entry from LJK B with counterparty LJK A
  - Flag mismatches for review

Step 3: Aggregate by Category
  - Group by transaction_type
  - Sum nominal_amount_idr and outstanding_balance per category
  - Calculate total intragroup exposure

Step 4: Generate Summary Matrices
  - LJK-to-LJK exposure matrix (13x13 grid)
  - Per-transaction-type aggregation
  - Total intragroup exposure as % of total assets

Step 5: Limit Checks
  - Compare aggregated exposures against regulatory limits
  - Flag breaches or near-breaches
```

### 2.5 Reconciliation Matrix

The system generates a reconciliation matrix showing all LJK pairs:

```
              Bank    Sinarmas   Sinarmas   MSIG    ...
              Sinarmas Sekuritas  MSIG Life  General
Bank Sinarmas    -       150B      200B      80B    ...
Sin. Sekuritas  150B       -        50B      30B    ...
Sin. MSIG Life  200B     50B         -       100B   ...
MSIG General     80B     30B       100B        -    ...
...
```

---

## 3. Report Pages & User Stories

### 3.1 Transaction Input Page

**Route**: `/worksheet/intragroup/:ljkId`

**UI Description**: Form for each LJK to input their intragroup transactions.

**User Story**: As a Maker, I want to input intragroup transactions for my LJK so that the data can be consolidated into the integrated report.

**Fields**:
- Counterparty LJK (dropdown from company list)
- Transaction Type (dropdown)
- Transaction Subtype (text)
- Currency (dropdown)
- Nominal Amount (number)
- Outstanding Balance (number)
- Interest Rate (number, optional)
- Maturity Date (date picker, optional)
- Terms & Conditions (textarea)
- Arm's Length (toggle: Yes/No)
- Remarks (textarea)

**Actions**: Save as Draft, Submit for Review, Import from CSV/XLSX

### 3.2 Transaction Summary Page

**Route**: `/report/transaksi-intragroup`

**UI Description**: Summary table of all intragroup transaction reports by period.

| Column | Description |
|---|---|
| Reporting Period | Month/Year |
| LJK Count | Number of LJK that have submitted |
| Total Transactions | Count of transactions |
| Total Nominal (IDR) | Sum of all transaction nominals |
| Status | Consolidation status |

**Tabs**: Published, Status Approval, Need Action, Draft

### 3.3 Report Overview Page

**Route**: `/report/transaksi-intragroup/:id/overview`

**UI Description**: Consolidated overview showing:
1. Summary statistics (total exposure, transaction count, % of assets)
2. Transaction type breakdown (pie/bar chart)
3. LJK-to-LJK exposure matrix
4. Reconciliation status (matched vs unmatched)

### 3.4 Report Detail Page

**Route**: `/report/transaksi-intragroup/:id/detail`

**UI Description**: Drill-down view showing:
- Per-LJK transaction list
- Per-transaction-type aggregation
- Individual transaction details
- Reconciliation mismatches highlighted in red

### 3.5 Reconciliation Review Page

**Route**: `/report/transaksi-intragroup/:id/reconciliation`

**UI Description**: Side-by-side comparison of paired transactions:

```
LJK A Reports:                    LJK B Reports:
+------------------+              +------------------+
| Counterparty: B  |              | Counterparty: A  |
| Type: Placement  |              | Type: Placement  |
| Amount: 150B IDR |              | Amount: 150B IDR |
| Status: MATCHED  |              | Status: MATCHED  |
+------------------+              +------------------+

| Counterparty: B  |              | (NO MATCH FOUND) |
| Type: Lending    |              |                  |
| Amount: 50B IDR  |              |                  |
| Status: UNMATCHED|              |                  |
+------------------+              +------------------+
```

---

## 4. Module Components

### 4.1 Services

| Service | Responsibility |
|---|---|
| `IntragroupTransactionService` | CRUD for individual transaction records. |
| `IntragroupConsolidationService` | Aggregates all approved transactions into the consolidated report. |
| `PairMatchingService` | Matches transaction pairs (LJK A -> LJK B vs LJK B -> LJK A) and identifies mismatches. |
| `ExposureCalculationService` | Calculates total exposure per LJK pair, per transaction type, and overall. |
| `ReconciliationService` | Generates reconciliation matrix and flags discrepancies. |
| `LimitCheckService` | Compares exposures against regulatory thresholds and flags breaches. |
| `IntragroupExportService` | Generates Excel/PDF export in OJK format. |

### 4.2 UI Components

| Component | Description |
|---|---|
| `TransactionInputForm` | Dynamic form for entering individual transactions. |
| `TransactionSummaryPage` | List view with tabs (Published, Status Approval, Need Action, Draft). |
| `IntragroupOverviewPage` | Charts + matrix + summary stats. |
| `IntragroupDetailPage` | Per-LJK and per-type drill-down. |
| `ReconciliationReviewPage` | Side-by-side pair matching view. |
| `ExposureMatrixTable` | LJK-to-LJK grid showing bilateral exposures. |
| `MismatchAlert` | Highlights unreconciled transactions. |

### 4.3 Database Tables

| Table | Key Columns | Description |
|---|---|---|
| `intragroup_transactions` | id, reporting_period, reporting_ljk_id, counterparty_ljk_id, transaction_type, nominal_amount_idr, outstanding_balance, status | Individual transaction records |
| `intragroup_report_headers` | id, period_month, period_year, total_nominal, total_transactions, consolidation_status | Report header per period |
| `intragroup_reconciliation` | id, report_id, ljk_a_txn_id, ljk_b_txn_id, match_status, discrepancy_amount | Pair matching results |
| `intragroup_exposure_matrix` | report_id, ljk_from_id, ljk_to_id, total_exposure | Aggregated bilateral exposures |

---

## 5. Reusable Core Modules Used

| Core Module | How It's Used |
|---|---|
| Approval Workflow Module | Transaction submission: Maker -> Checker -> Approver |
| CRUD Engine Module | Transaction CRUD with validation |
| Data Table Module | Summary page with tabs, search, filter, 3-dot menu |
| Form Engine Module | Transaction input form with dynamic fields |
| Import/Export Engine Module | Bulk import transactions via CSV; export report to Excel |
| Draft Management Module | Save transaction input as draft |
| Notification Module | Email notifications on submit/approve/reject; toast for success/error |
| Confirmation Dialog Module | Submit, delete, export confirmations |
| Role & Permission Module | Controls who can input, review, approve, view reports |
| Activity Logger | Logs all transaction and report actions |

---

## 6. Integration Points

```
Parameter Module (Company)         Worksheet Module (Intragroup)
  |                                   |
  | provides:                         | provides:
  | - LJK entity list                 | - raw transaction data per LJK
  | - company metadata                | - approved transaction records
  |                                   |
  +----> Intragroup Consolidation <---+
                    |
                    v
          Transaksi Intragroup Report
                    |
                    +--> Exposure Matrix
                    +--> Reconciliation Status
                    +--> Export for OJK
```
