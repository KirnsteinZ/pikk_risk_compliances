import prisma from "../../infrastructure/prisma";
import { AppError } from "../../middleware/error";

export class MatrixProfilRisikoService {
  async list(riskType?: string) {
    const where = riskType ? { riskType } : {};
    return prisma.parameterMatrixProfilRisiko.findMany({ where, orderBy: { riskType: "asc" } });
  }

  async getById(id: string) {
    const param = await prisma.parameterMatrixProfilRisiko.findUnique({ where: { id } });
    if (!param) throw new AppError(404, "Matrix Profil Risiko not found");
    return param;
  }

  async create(data: {
    riskType: string;
    inherentWeight: number;
    kpmrWeight: number;
    compositeWeight?: number;
    effectiveFrom: string;
    effectiveTo?: string;
  }) {
    return prisma.parameterMatrixProfilRisiko.create({
      data: {
        ...data,
        effectiveFrom: new Date(data.effectiveFrom),
        effectiveTo: data.effectiveTo ? new Date(data.effectiveTo) : null,
      },
    });
  }

  async update(id: string, data: {
    inherentWeight?: number;
    kpmrWeight?: number;
    compositeWeight?: number;
    status?: string;
    effectiveTo?: string;
  }) {
    return prisma.parameterMatrixProfilRisiko.update({
      where: { id },
      data: {
        ...data,
        effectiveTo: data.effectiveTo ? new Date(data.effectiveTo) : undefined,
      },
    });
  }

  async delete(id: string) {
    const param = await prisma.parameterMatrixProfilRisiko.findUnique({ where: { id } });
    if (!param) throw new AppError(404, "Matrix not found");
    if (param.status === "PUBLISHED") throw new AppError(400, "Cannot delete published matrix");
    await prisma.parameterMatrixProfilRisiko.delete({ where: { id } });
  }

  async getEffectiveWeights(riskType: string, date: Date = new Date()) {
    return prisma.parameterMatrixProfilRisiko.findFirst({
      where: {
        riskType,
        status: "PUBLISHED",
        effectiveFrom: { lte: date },
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: date } }],
      },
    });
  }
}

export const matrixProfilRisikoService = new MatrixProfilRisikoService();
