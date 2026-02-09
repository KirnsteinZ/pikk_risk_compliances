import prisma from "../../infrastructure/prisma";
import { AppError } from "../../middleware/error";

export class KpmrService {
  async list(riskType?: string, status?: string) {
    const where = {
      ...(riskType ? { riskType } : {}),
      ...(status ? { status } : {}),
    };
    return prisma.parameterKpmr.findMany({ where, orderBy: { riskType: "asc" } });
  }

  async getById(id: string) {
    const param = await prisma.parameterKpmr.findUnique({ where: { id } });
    if (!param) throw new AppError(404, "Parameter KPMR not found");
    return param;
  }

  async create(data: { riskType: string; name: string; description?: string; period: string; config?: Record<string, unknown> }) {
    return prisma.parameterKpmr.create({
      data: { ...data, config: data.config as object },
    });
  }

  async update(id: string, data: { name?: string; description?: string; status?: string; config?: Record<string, unknown> }) {
    return prisma.parameterKpmr.update({
      where: { id },
      data: { ...data, config: data.config as object },
    });
  }

  async delete(id: string) {
    const param = await prisma.parameterKpmr.findUnique({ where: { id } });
    if (!param) throw new AppError(404, "Parameter KPMR not found");
    if (param.status === "PUBLISHED") throw new AppError(400, "Cannot delete published parameter");
    await prisma.parameterKpmr.delete({ where: { id } });
  }
}

export const kpmrService = new KpmrService();
