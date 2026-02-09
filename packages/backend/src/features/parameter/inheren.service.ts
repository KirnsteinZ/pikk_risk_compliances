import prisma from "../../infrastructure/prisma";
import { AppError } from "../../middleware/error";

export class InherenService {
  async list(riskType?: string, status?: string) {
    const where = {
      ...(riskType ? { riskType } : {}),
      ...(status ? { status } : {}),
    };
    return prisma.parameterInheren.findMany({
      where,
      include: { thresholds: { orderBy: { sortOrder: "asc" } } },
      orderBy: { riskType: "asc" },
    });
  }

  async getById(id: string) {
    const param = await prisma.parameterInheren.findUnique({
      where: { id },
      include: { thresholds: { orderBy: { sortOrder: "asc" } } },
    });
    if (!param) throw new AppError(404, "Parameter Inheren not found");
    return param;
  }

  async create(data: {
    riskType: string;
    name: string;
    description?: string;
    period: string;
    thresholds?: {
      sandiCode: string;
      sandiName: string;
      minValue?: number;
      maxValue?: number;
      guideText?: string;
      rating?: number;
      mappedScore?: number;
      sortOrder?: number;
    }[];
  }) {
    return prisma.parameterInheren.create({
      data: {
        riskType: data.riskType,
        name: data.name,
        description: data.description,
        period: data.period,
        thresholds: data.thresholds ? { create: data.thresholds } : undefined,
      },
      include: { thresholds: { orderBy: { sortOrder: "asc" } } },
    });
  }

  async update(id: string, data: { name?: string; description?: string; status?: string }) {
    return prisma.parameterInheren.update({
      where: { id },
      data,
      include: { thresholds: { orderBy: { sortOrder: "asc" } } },
    });
  }

  async updateThresholds(
    paramId: string,
    thresholds: {
      id?: string;
      sandiCode: string;
      sandiName: string;
      minValue?: number;
      maxValue?: number;
      guideText?: string;
      rating?: number;
      mappedScore?: number;
      sortOrder?: number;
    }[]
  ) {
    await prisma.parameterInherenThreshold.deleteMany({ where: { parameterInherenId: paramId } });
    const created = await Promise.all(
      thresholds.map((t) =>
        prisma.parameterInherenThreshold.create({
          data: { parameterInherenId: paramId, ...t, id: undefined },
        })
      )
    );
    return created;
  }

  async delete(id: string) {
    const param = await prisma.parameterInheren.findUnique({ where: { id } });
    if (!param) throw new AppError(404, "Parameter Inheren not found");
    if (param.status === "PUBLISHED") throw new AppError(400, "Cannot delete published parameter");
    await prisma.parameterInheren.delete({ where: { id } });
  }
}

export const inherenService = new InherenService();
