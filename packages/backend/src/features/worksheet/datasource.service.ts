import prisma from "../../infrastructure/prisma";
import { AppError } from "../../middleware/error";
import { STATUS } from "../../types";

export class DataSourceService {
  async list(companyId?: string, riskType?: string, period?: string, status?: string) {
    const where = {
      ...(companyId ? { companyId } : {}),
      ...(riskType ? { riskType } : {}),
      ...(period ? { period } : {}),
      ...(status ? { status } : {}),
    };
    return prisma.worksheetSourceData.findMany({
      where,
      include: {
        company: true,
        inherentValues: { orderBy: { sortOrder: "asc" } },
        kpmrValues: { orderBy: { sortOrder: "asc" } },
      },
      orderBy: [{ period: "desc" }, { riskType: "asc" }],
    });
  }

  async getById(id: string) {
    const ds = await prisma.worksheetSourceData.findUnique({
      where: { id },
      include: {
        company: true,
        inherentValues: { orderBy: { sortOrder: "asc" } },
        kpmrValues: { orderBy: { sortOrder: "asc" } },
      },
    });
    if (!ds) throw new AppError(404, "Worksheet Data Source not found");
    return ds;
  }

  async create(data: {
    companyId: string;
    riskType: string;
    period: string;
    inherentValues?: {
      sandiCode: string;
      category?: string;
      value?: number;
      qualitativeRating?: number;
      petunjukPengisian?: string;
      keterangan?: string;
      sortOrder?: number;
    }[];
    kpmrValues?: {
      sandiCode: string;
      rating?: number;
      petunjukPengisian?: string;
      keterangan?: string;
      sortOrder?: number;
    }[];
  }) {
    return prisma.worksheetSourceData.create({
      data: {
        companyId: data.companyId,
        riskType: data.riskType,
        period: data.period,
        inherentValues: data.inherentValues ? { create: data.inherentValues } : undefined,
        kpmrValues: data.kpmrValues ? { create: data.kpmrValues } : undefined,
      },
      include: {
        company: true,
        inherentValues: { orderBy: { sortOrder: "asc" } },
        kpmrValues: { orderBy: { sortOrder: "asc" } },
      },
    });
  }

  async update(id: string, data: { status?: string }) {
    const ds = await prisma.worksheetSourceData.findUnique({ where: { id } });
    if (!ds) throw new AppError(404, "Worksheet Data Source not found");
    return prisma.worksheetSourceData.update({
      where: { id },
      data,
      include: {
        company: true,
        inherentValues: { orderBy: { sortOrder: "asc" } },
        kpmrValues: { orderBy: { sortOrder: "asc" } },
      },
    });
  }

  async updateInherentValues(
    worksheetId: string,
    values: {
      sandiCode: string;
      category?: string;
      value?: number;
      qualitativeRating?: number;
      petunjukPengisian?: string;
      keterangan?: string;
      sortOrder?: number;
    }[]
  ) {
    await prisma.worksheetInherentValue.deleteMany({ where: { worksheetSourceDataId: worksheetId } });
    return Promise.all(
      values.map((v) =>
        prisma.worksheetInherentValue.create({
          data: { worksheetSourceDataId: worksheetId, ...v },
        })
      )
    );
  }

  async updateKpmrValues(
    worksheetId: string,
    values: {
      sandiCode: string;
      rating?: number;
      petunjukPengisian?: string;
      keterangan?: string;
      sortOrder?: number;
    }[]
  ) {
    await prisma.worksheetKpmrValue.deleteMany({ where: { worksheetSourceDataId: worksheetId } });
    return Promise.all(
      values.map((v) =>
        prisma.worksheetKpmrValue.create({
          data: { worksheetSourceDataId: worksheetId, ...v },
        })
      )
    );
  }

  async delete(id: string) {
    const ds = await prisma.worksheetSourceData.findUnique({ where: { id } });
    if (!ds) throw new AppError(404, "Worksheet Data Source not found");
    if (ds.status === STATUS.PUBLISHED) {
      throw new AppError(400, "Cannot delete published data source");
    }
    await prisma.worksheetSourceData.delete({ where: { id } });
  }
}

export const dataSourceService = new DataSourceService();
