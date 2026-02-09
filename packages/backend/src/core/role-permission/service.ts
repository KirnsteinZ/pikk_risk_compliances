import prisma from "../../infrastructure/prisma";
import { AppError } from "../../middleware/error";
import bcrypt from "bcryptjs";

export class RolePermissionService {
  async listRoles() {
    return prisma.role.findMany({
      include: { permissions: true },
      orderBy: { name: "asc" },
    });
  }

  async getRoleById(id: string) {
    const role = await prisma.role.findUnique({
      where: { id },
      include: { permissions: true },
    });
    if (!role) throw new AppError(404, "Role not found");
    return role;
  }

  async createRole(data: { name: string; code: string; description?: string; permissions?: { resource: string; action: string }[] }) {
    return prisma.role.create({
      data: {
        name: data.name,
        code: data.code,
        description: data.description,
        permissions: data.permissions ? {
          create: data.permissions,
        } : undefined,
      },
      include: { permissions: true },
    });
  }

  async updateRole(id: string, data: { name?: string; description?: string; isActive?: boolean }) {
    return prisma.role.update({
      where: { id },
      data,
      include: { permissions: true },
    });
  }

  async listUsers(page = 1, limit = 20, search?: string) {
    const where = search ? {
      OR: [
        { fullName: { contains: search, mode: "insensitive" as const } },
        { username: { contains: search, mode: "insensitive" as const } },
        { email: { contains: search, mode: "insensitive" as const } },
      ],
    } : {};

    const [data, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          companyRoles: {
            include: { company: true, role: true },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { fullName: "asc" },
      }),
      prisma.user.count({ where }),
    ]);

    return {
      data: data.map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        fullName: u.fullName,
        isActive: u.isActive,
        isLocked: u.isLocked,
        lastLoginAt: u.lastLoginAt,
        companyRoles: u.companyRoles.map((cr) => ({
          id: cr.id,
          companyId: cr.companyId,
          companyName: cr.company.name,
          companyCode: cr.company.code,
          roleId: cr.roleId,
          roleName: cr.role.name,
          roleCode: cr.role.code,
          isPrimary: cr.isPrimary,
        })),
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async createUser(data: {
    username: string;
    email: string;
    password: string;
    fullName: string;
    companyRoles?: { companyId: string; roleId: string; isPrimary?: boolean }[];
  }) {
    const passwordHash = await bcrypt.hash(data.password, 10);
    return prisma.user.create({
      data: {
        username: data.username,
        email: data.email,
        passwordHash,
        fullName: data.fullName,
        companyRoles: data.companyRoles ? {
          create: data.companyRoles,
        } : undefined,
      },
      include: {
        companyRoles: { include: { company: true, role: true } },
      },
    });
  }

  async updateUser(id: string, data: { fullName?: string; email?: string; isActive?: boolean; isLocked?: boolean }) {
    return prisma.user.update({
      where: { id },
      data,
      include: {
        companyRoles: { include: { company: true, role: true } },
      },
    });
  }

  async updateUserCompanyRoles(userId: string, companyRoles: { companyId: string; roleId: string; isPrimary?: boolean }[]) {
    await prisma.userCompanyRole.deleteMany({ where: { userId } });
    const created = await Promise.all(
      companyRoles.map((cr) =>
        prisma.userCompanyRole.create({
          data: { userId, ...cr },
          include: { company: true, role: true },
        })
      )
    );
    return created;
  }

  async deleteUser(id: string) {
    await prisma.user.delete({ where: { id } });
  }
}

export const rolePermissionService = new RolePermissionService();
