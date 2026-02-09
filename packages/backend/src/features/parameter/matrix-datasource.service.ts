import prisma from "../../infrastructure/prisma";
import { AppError } from "../../middleware/error";

export class MatrixDataSourceService {
  async list(riskType?: string) {
    const where = riskType ? { riskType } : {};
    return prisma.parameterMatrixDataSource.findMany({
      where,
      orderBy: [{ riskType: "asc" }, { sandiCode: "asc" }],
    });
  }

  async getById(id: string) {
    const param = await prisma.parameterMatrixDataSource.findUnique({ where: { id } });
    if (!param) throw new AppError(404, "Matrix Data Source not found");
    return param;
  }

  async create(data: { riskType: string; sandiCode: string; sandiName: string; bobot: number }) {
    return prisma.parameterMatrixDataSource.create({ data });
  }

  async update(id: string, data: { bobot?: number; status?: string }) {
    return prisma.parameterMatrixDataSource.update({ where: { id }, data });
  }

  async bulkUpdate(items: { id: string; bobot: number }[]) {
    const updated = await Promise.all(
      items.map((item) =>
        prisma.parameterMatrixDataSource.update({
          where: { id: item.id },
          data: { bobot: item.bobot },
        })
      )
    );
    return updated;
  }

  async delete(id: string) {
    const param = await prisma.parameterMatrixDataSource.findUnique({ where: { id } });
    if (!param) throw new AppError(404, "Matrix Data Source not found");
    if (param.status === "PUBLISHED") throw new AppError(400, "Cannot delete published matrix");
    await prisma.parameterMatrixDataSource.delete({ where: { id } });
  }
}

export const matrixDataSourceService = new MatrixDataSourceService();
