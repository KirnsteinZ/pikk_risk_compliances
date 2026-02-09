import prisma from "../../infrastructure/prisma";
import { AppError } from "../../middleware/error";

export class SandiAcuanService {
  async listDatasourceCodes(riskType?: string) {
    const where = riskType ? { riskType } : {};
    return prisma.datasourceCode.findMany({
      where,
      include: { picMappings: { include: { company: true } } },
      orderBy: [{ riskType: "asc" }, { sortOrder: "asc" }],
    });
  }

  async getDatasourceCodeById(id: string) {
    const code = await prisma.datasourceCode.findUnique({
      where: { id },
      include: { picMappings: { include: { company: true } } },
    });
    if (!code) throw new AppError(404, "Datasource code not found");
    return code;
  }

  async createDatasourceCode(data: {
    code: string;
    name: string;
    riskType: string;
    category?: string;
    aggregationMethod?: string;
    petunjukPengisian?: string;
    sortOrder?: number;
  }) {
    return prisma.datasourceCode.create({ data });
  }

  async updateDatasourceCode(id: string, data: {
    name?: string;
    category?: string;
    aggregationMethod?: string;
    petunjukPengisian?: string;
    isActive?: boolean;
    sortOrder?: number;
  }) {
    return prisma.datasourceCode.update({ where: { id }, data });
  }

  async updatePicMapping(datasourceCodeId: string, mappings: {
    assignmentMode: string;
    companyType?: string;
    companyId?: string;
  }[]) {
    await prisma.sandiAcuanPicMapping.deleteMany({ where: { datasourceCodeId } });
    const created = await Promise.all(
      mappings.map((m) =>
        prisma.sandiAcuanPicMapping.create({
          data: { datasourceCodeId, ...m },
          include: { company: true },
        })
      )
    );
    return created;
  }

  async resolvePicCompanies(datasourceCodeId: string): Promise<string[]> {
    const mappings = await prisma.sandiAcuanPicMapping.findMany({
      where: { datasourceCodeId, isActive: true },
      include: { company: true },
    });

    const companyIds: string[] = [];
    for (const mapping of mappings) {
      if (mapping.assignmentMode === "ALL_LJK") {
        const allCompanies = await prisma.company.findMany({ where: { isActive: true }, select: { id: true } });
        return allCompanies.map((c) => c.id);
      } else if (mapping.assignmentMode === "COMPANY_TYPE" && mapping.companyType) {
        const companies = await prisma.company.findMany({
          where: { companyType: mapping.companyType, isActive: true },
          select: { id: true },
        });
        companyIds.push(...companies.map((c) => c.id));
      } else if (mapping.assignmentMode === "INDIVIDUAL_LJK" && mapping.companyId) {
        companyIds.push(mapping.companyId);
      }
    }
    return [...new Set(companyIds)];
  }
}

export const sandiAcuanService = new SandiAcuanService();
