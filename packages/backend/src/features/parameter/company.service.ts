import prisma from "../../infrastructure/prisma";
import { AppError } from "../../middleware/error";

export class CompanyService {
  async list(search?: string) {
    const where = search
      ? { OR: [{ name: { contains: search, mode: "insensitive" as const } }, { code: { contains: search, mode: "insensitive" as const } }] }
      : {};
    return prisma.company.findMany({ where, orderBy: { name: "asc" } });
  }

  async getById(id: string) {
    const company = await prisma.company.findUnique({ where: { id } });
    if (!company) throw new AppError(404, "Company not found");
    return company;
  }

  async create(data: { code: string; name: string; companyType: string }) {
    return prisma.company.create({ data });
  }

  async update(id: string, data: { name?: string; companyType?: string; isActive?: boolean }) {
    return prisma.company.update({ where: { id }, data });
  }

  async delete(id: string) {
    await prisma.company.delete({ where: { id } });
  }

  async getCompanyTypes() {
    const companies = await prisma.company.findMany({ select: { companyType: true }, distinct: ["companyType"] });
    return companies.map((c) => c.companyType);
  }
}

export const companyService = new CompanyService();
