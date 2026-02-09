import prisma from "../../infrastructure/prisma";
import { AGGREGATION_METHODS } from "../../types";

export class ConsolidatedService {
  async list(riskType?: string, period?: string) {
    const where = {
      ...(riskType ? { riskType } : {}),
      ...(period ? { period } : {}),
    };
    return prisma.worksheetConsolidated.findMany({
      where,
      orderBy: [{ riskType: "asc" }, { sandiCode: "asc" }],
    });
  }

  async generate(riskType: string, period: string) {
    const datasourceCodes = await prisma.datasourceCode.findMany({
      where: { riskType, isActive: true },
      include: { picMappings: { where: { isActive: true } } },
      orderBy: { sortOrder: "asc" },
    });

    const results = [];

    for (const dsCode of datasourceCodes) {
      let picCompanyIds: string[] = [];

      for (const mapping of dsCode.picMappings) {
        if (mapping.assignmentMode === "ALL_LJK") {
          const allCompanies = await prisma.company.findMany({
            where: { isActive: true },
            select: { id: true },
          });
          picCompanyIds = allCompanies.map((c) => c.id);
          break;
        } else if (mapping.assignmentMode === "COMPANY_TYPE" && mapping.companyType) {
          const companies = await prisma.company.findMany({
            where: { companyType: mapping.companyType, isActive: true },
            select: { id: true },
          });
          picCompanyIds.push(...companies.map((c) => c.id));
        } else if (mapping.assignmentMode === "INDIVIDUAL_LJK" && mapping.companyId) {
          picCompanyIds.push(mapping.companyId);
        }
      }

      picCompanyIds = [...new Set(picCompanyIds)];

      const publishedSources = await prisma.worksheetSourceData.findMany({
        where: {
          riskType,
          period,
          status: "PUBLISHED",
          companyId: { in: picCompanyIds },
        },
        include: {
          company: true,
          inherentValues: { where: { sandiCode: dsCode.code } },
          kpmrValues: { where: { sandiCode: dsCode.code } },
        },
      });

      const companyData: Record<string, { companyName: string; value: number | null; keterangan: string | null }> = {};
      for (const source of publishedSources) {
        const inherentVal = source.inherentValues[0];
        const kpmrVal = source.kpmrValues[0];
        companyData[source.companyId] = {
          companyName: source.company.name,
          value: inherentVal?.value ?? kpmrVal?.rating ?? null,
          keterangan: inherentVal?.keterangan ?? kpmrVal?.keterangan ?? null,
        };
      }

      const values = Object.values(companyData)
        .map((d) => d.value)
        .filter((v): v is number => v !== null);

      let consolidatedValue: number | null = null;
      if (values.length > 0) {
        if (dsCode.aggregationMethod === AGGREGATION_METHODS.AVERAGE) {
          consolidatedValue = values.reduce((a, b) => a + b, 0) / values.length;
        } else {
          consolidatedValue = values.reduce((a, b) => a + b, 0);
        }
      }

      const record = await prisma.worksheetConsolidated.upsert({
        where: {
          riskType_period_sandiCode: { riskType, period, sandiCode: dsCode.code },
        },
        update: {
          sandiAcuan: dsCode.code,
          data: {
            consolidatedValue,
            aggregationMethod: dsCode.aggregationMethod,
            companyData,
            totalCompanies: picCompanyIds.length,
            publishedCompanies: publishedSources.length,
          } as object,
        },
        create: {
          riskType,
          period,
          sandiCode: dsCode.code,
          sandiAcuan: dsCode.code,
          data: {
            consolidatedValue,
            aggregationMethod: dsCode.aggregationMethod,
            companyData,
            totalCompanies: picCompanyIds.length,
            publishedCompanies: publishedSources.length,
          } as object,
        },
      });

      results.push(record);
    }

    return results;
  }

  async getConsolidatedView(riskType: string, period: string) {
    const consolidated = await prisma.worksheetConsolidated.findMany({
      where: { riskType, period },
      orderBy: { sandiCode: "asc" },
    });
    return consolidated;
  }
}

export const consolidatedService = new ConsolidatedService();
