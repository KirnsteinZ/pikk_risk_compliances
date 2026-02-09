# Report Module Documentation

This directory contains detailed design documents for each report type in the Dashboard Konglomerasi Keuangan system.

## Reports by Phase

### Phase 1 - Profil Risiko Terintegrasi
| Document | Description |
|---|---|
| [01 - Profil Risiko Terintegrasi](./01_REPORT_PROFIL_RISIKO_TERINTEGRASI.md) | Integrated risk profile consolidating inherent and KPMR scores from all LJK entities for OJK submission. Composite = (Inherent x KPMR) / 2. |

### Phase 2 - Transaksi Intragroup & KPMM
| Document | Description |
|---|---|
| [02 - Transaksi Intragroup](./02_REPORT_TRANSAKSI_INTRAGROUP.md) | Intragroup transaction monitoring with pair matching, reconciliation matrix, and exposure analysis between LJK entities. |
| [03 - KPMM Terintegrasi](./03_REPORT_KPMM_TERINTEGRASI.md) | Integrated minimum capital adequacy (CAR) calculation consolidating Tier 1/Tier 2 capital and ATMR across all LJK with intragroup eliminations. |

### Phase 3 - Risk Appetite & Risk Tolerance
| Document | Description |
|---|---|
| [04 - RART Monitoring](./04_REPORT_RART_MONITORING.md) | Risk appetite and tolerance monitoring with heatmap dashboard, breach detection, trend analysis, and response management. |

### Phase 4 - Stress Testing & Bank Risk Profile
| Document | Description |
|---|---|
| [05 - Stress Testing Terintegrasi](./05_REPORT_STRESS_TESTING_TERINTEGRASI.md) | Integrated stress testing with scenario management, per-LJK impact assessment, capital buffer analysis, and sensitivity analysis. |
| [06 - Profil Risiko Bank/LJK](./06_REPORT_PROFIL_RISIKO_BANK_LJK.md) | Individual entity risk profiles using entity-type-specific Kertas Kerja (Bank, Insurance, Securities, Multifinance) with cross-entity comparison. |

## Report Interconnections

```
Phase 1                Phase 2              Phase 3            Phase 4
                                            
Profil Risiko    -->   KPMM          -->   RART        -->   Stress Testing
Terintegrasi     |     Terintegrasi   |    Monitoring    |    Terintegrasi
                 |                    |                  |
                 |     Transaksi      |                  |    Profil Risiko
                 +-->  Intragroup ----+                  +--> Bank / LJK
                       (feeds KPMM                           (feeds Stress
                        eliminations)                         Testing baseline)
```

All reports share the same core modules: Approval Workflow, Data Table, Import/Export, Notification, Role & Permission, Activity Logger.
