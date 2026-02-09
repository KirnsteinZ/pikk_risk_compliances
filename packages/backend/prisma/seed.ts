import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminRole = await prisma.role.upsert({
    where: { code: "ADMIN" },
    update: {},
    create: { name: "Administrator", code: "ADMIN", description: "System administrator" },
  });

  const makerRole = await prisma.role.upsert({
    where: { code: "MAKER" },
    update: {},
    create: { name: "Maker", code: "MAKER", description: "Data entry role" },
  });

  const checkerRole = await prisma.role.upsert({
    where: { code: "CHECKER" },
    update: {},
    create: { name: "Checker", code: "CHECKER", description: "Data reviewer role" },
  });

  const approverRole = await prisma.role.upsert({
    where: { code: "APPROVER" },
    update: {},
    create: { name: "Approver", code: "APPROVER", description: "Data approver role" },
  });

  const viewerRole = await prisma.role.upsert({
    where: { code: "VIEWER" },
    update: {},
    create: { name: "Viewer", code: "VIEWER", description: "Read-only role" },
  });

  const mlermMakerRole = await prisma.role.upsert({
    where: { code: "MLERM_MAKER" },
    update: {},
    create: { name: "MLERM Maker", code: "MLERM_MAKER", description: "MLERM data entry for risk profile" },
  });

  const mlermCheckerRole = await prisma.role.upsert({
    where: { code: "MLERM_CHECKER" },
    update: {},
    create: { name: "MLERM Checker", code: "MLERM_CHECKER", description: "MLERM reviewer for risk profile" },
  });

  const mlermApproverRole = await prisma.role.upsert({
    where: { code: "MLERM_APPROVER" },
    update: {},
    create: { name: "MLERM Approver", code: "MLERM_APPROVER", description: "MLERM approver for risk profile" },
  });

  const companies = [
    { code: "BSI", name: "PT Bank Sinarmas Tbk", companyType: "BANK" },
    { code: "ASJ", name: "PT Asuransi Simas Jiwa", companyType: "INSURANCE" },
    { code: "ASN", name: "PT Asuransi Sinar Mas", companyType: "INSURANCE" },
    { code: "ASM", name: "PT Asuransi Simas Net", companyType: "INSURANCE" },
    { code: "SFI", name: "PT Sinar Mas Finansial", companyType: "MULTIFINANCE" },
    { code: "SMH", name: "PT Simas Multifinance", companyType: "MULTIFINANCE" },
    { code: "SMI", name: "PT Sinarmas Investasi", companyType: "SECURITIES" },
    { code: "SSK", name: "PT Sinarmas Sekuritas", companyType: "SECURITIES" },
    { code: "SAM", name: "PT Sinarmas Asset Management", companyType: "ASSET_MANAGEMENT" },
    { code: "SIS", name: "Sinarmas Insurance S.A", companyType: "INSURANCE_INTL" },
    { code: "SVL", name: "PT Simas Ventura Lestari", companyType: "VENTURE_CAPITAL" },
    { code: "SDN", name: "PT Simas Dana", companyType: "PENSION_FUND" },
  ];

  const createdCompanies = [];
  for (const company of companies) {
    const created = await prisma.company.upsert({
      where: { code: company.code },
      update: {},
      create: company,
    });
    createdCompanies.push(created);
  }

  const passwordHash = await bcrypt.hash("admin123", 10);

  const adminUser = await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      email: "admin@fsis.co.id",
      passwordHash,
      fullName: "System Administrator",
    },
  });

  await prisma.userCompanyRole.upsert({
    where: {
      userId_companyId_roleId: {
        userId: adminUser.id,
        companyId: createdCompanies[0].id,
        roleId: adminRole.id,
      },
    },
    update: {},
    create: {
      userId: adminUser.id,
      companyId: createdCompanies[0].id,
      roleId: adminRole.id,
      isPrimary: true,
    },
  });

  const makerUser = await prisma.user.upsert({
    where: { username: "maker_bsi" },
    update: {},
    create: {
      username: "maker_bsi",
      email: "maker@bsi.co.id",
      passwordHash,
      fullName: "Maker BSI",
    },
  });

  await prisma.userCompanyRole.upsert({
    where: {
      userId_companyId_roleId: {
        userId: makerUser.id,
        companyId: createdCompanies[0].id,
        roleId: makerRole.id,
      },
    },
    update: {},
    create: {
      userId: makerUser.id,
      companyId: createdCompanies[0].id,
      roleId: makerRole.id,
      isPrimary: true,
    },
  });

  const mlermUser = await prisma.user.upsert({
    where: { username: "mlerm_maker" },
    update: {},
    create: {
      username: "mlerm_maker",
      email: "mlerm@fsis.co.id",
      passwordHash,
      fullName: "MLERM Maker",
    },
  });

  await prisma.userCompanyRole.upsert({
    where: {
      userId_companyId_roleId: {
        userId: mlermUser.id,
        companyId: createdCompanies[0].id,
        roleId: mlermMakerRole.id,
      },
    },
    update: {},
    create: {
      userId: mlermUser.id,
      companyId: createdCompanies[0].id,
      roleId: mlermMakerRole.id,
      isPrimary: true,
    },
  });

  const internalWorkflow = await prisma.approvalWorkflowDefinition.upsert({
    where: { entityType_orgType: { entityType: "DEFAULT", orgType: "INTERNAL" } },
    update: {},
    create: {
      entityType: "DEFAULT",
      orgType: "INTERNAL",
      name: "Internal 3-Stage Approval",
      description: "Maker -> Checker -> Approver (for internal users)",
      stages: {
        create: [
          { stageOrder: 1, name: "Checker Review", roleId: checkerRole.id, action: "CHECK" },
          { stageOrder: 2, name: "Approver Review", roleId: approverRole.id, action: "APPROVE" },
        ],
      },
    },
  });

  const externalWorkflow = await prisma.approvalWorkflowDefinition.upsert({
    where: { entityType_orgType: { entityType: "DEFAULT", orgType: "LJK_EXTERNAL" } },
    update: {},
    create: {
      entityType: "DEFAULT",
      orgType: "LJK_EXTERNAL",
      name: "LJK 2-Stage Approval",
      description: "Maker -> Approver (for LJK external users)",
      stages: {
        create: [
          { stageOrder: 1, name: "Approver Review", roleId: approverRole.id, action: "APPROVE" },
        ],
      },
    },
  });

  const riskProfileWorkflow = await prisma.approvalWorkflowDefinition.upsert({
    where: { entityType_orgType: { entityType: "WORKSHEET_RISK_PROFILE", orgType: "INTERNAL" } },
    update: {},
    create: {
      entityType: "WORKSHEET_RISK_PROFILE",
      orgType: "INTERNAL",
      name: "Risk Profile 3-Stage Approval",
      description: "MLERM Maker -> MLERM Checker -> MLERM Approver",
      stages: {
        create: [
          { stageOrder: 1, name: "MLERM Checker Review", roleId: mlermCheckerRole.id, action: "CHECK" },
          { stageOrder: 2, name: "MLERM Approver Review", roleId: mlermApproverRole.id, action: "APPROVE" },
        ],
      },
    },
  });

  const riskTypes = [
    "KREDIT", "PASAR", "LIKUIDITAS", "OPERASIONAL",
    "HUKUM", "KEPATUHAN", "STRATEJIK", "REPUTASI",
    "IMBAL_HASIL", "ASURANSI", "INVESTASI", "TRANSAKSI_INTRAGROUP",
  ];

  for (const rt of riskTypes) {
    await prisma.parameterMatrixProfilRisiko.upsert({
      where: { id: `matrix-${rt}` },
      update: {},
      create: {
        id: `matrix-${rt}`,
        riskType: rt,
        inherentWeight: 0.5,
        kpmrWeight: 0.5,
        compositeWeight: 1.0,
        effectiveFrom: new Date("2025-01-01"),
        status: "PUBLISHED",
      },
    });
  }

  const sampleDatasourceCodes = [
    { code: "001", name: "NPL Ratio", riskType: "KREDIT", category: "QUANTITATIVE", aggregationMethod: "SUM" },
    { code: "002", name: "Coverage Ratio", riskType: "KREDIT", category: "QUANTITATIVE", aggregationMethod: "SUM" },
    { code: "010", name: "VaR Market Risk", riskType: "PASAR", category: "QUANTITATIVE", aggregationMethod: "SUM" },
    { code: "020", name: "LCR", riskType: "LIKUIDITAS", category: "QUANTITATIVE", aggregationMethod: "SUM" },
    { code: "030", name: "Operational Loss", riskType: "OPERASIONAL", category: "QUANTITATIVE", aggregationMethod: "SUM" },
    { code: "300", name: "Insurance Risk Ratio 1", riskType: "ASURANSI", category: "QUANTITATIVE", aggregationMethod: "AVERAGE" },
    { code: "301", name: "Insurance Risk Ratio 2", riskType: "ASURANSI", category: "QUANTITATIVE", aggregationMethod: "AVERAGE" },
    { code: "040", name: "Legal Compliance", riskType: "HUKUM", category: "QUALITATIVE", aggregationMethod: "SUM" },
    { code: "050", name: "Regulatory Compliance", riskType: "KEPATUHAN", category: "QUALITATIVE", aggregationMethod: "SUM" },
  ];

  for (const dc of sampleDatasourceCodes) {
    const created = await prisma.datasourceCode.upsert({
      where: { code: dc.code },
      update: {},
      create: { ...dc, sortOrder: parseInt(dc.code) },
    });

    await prisma.sandiAcuanPicMapping.upsert({
      where: { id: `pic-${dc.code}` },
      update: {},
      create: {
        id: `pic-${dc.code}`,
        datasourceCodeId: created.id,
        assignmentMode: "ALL_LJK",
      },
    });
  }

  console.log("Seed completed successfully");
  console.log(`Created ${companies.length} companies`);
  console.log(`Created roles: ADMIN, MAKER, CHECKER, APPROVER, VIEWER, MLERM_MAKER, MLERM_CHECKER, MLERM_APPROVER`);
  console.log(`Created users: admin (admin123), maker_bsi (admin123), mlerm_maker (admin123)`);
  console.log(`Created ${riskTypes.length} matrix profil risiko entries`);
  console.log(`Created ${sampleDatasourceCodes.length} datasource codes with PIC mappings`);
  console.log(`Created workflow definitions: Internal 3-Stage, LJK 2-Stage, Risk Profile 3-Stage`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
