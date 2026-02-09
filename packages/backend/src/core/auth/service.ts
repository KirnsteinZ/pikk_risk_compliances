import bcrypt from "bcryptjs";
import prisma from "../../infrastructure/prisma";
import { AppError } from "../../middleware/error";

const MAX_FAILED_ATTEMPTS = 5;

export class AuthService {
  async login(username: string, password: string) {
    const user = await prisma.user.findUnique({
      where: { username },
      include: {
        companyRoles: {
          include: { company: true, role: true },
          where: { role: { isActive: true } },
        },
      },
    });

    if (!user || !user.isActive) {
      throw new AppError(401, "Invalid credentials");
    }

    if (user.isLocked) {
      throw new AppError(423, "Account is locked. Contact administrator.");
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      const attempts = user.failedAttempts + 1;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedAttempts: attempts,
          isLocked: attempts >= MAX_FAILED_ATTEMPTS,
        },
      });
      throw new AppError(401, "Invalid credentials");
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { failedAttempts: 0, lastLoginAt: new Date() },
    });

    const primaryRole = user.companyRoles.find((cr) => cr.isPrimary) || user.companyRoles[0];

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
      },
      companyRoles: user.companyRoles.map((cr) => ({
        companyId: cr.companyId,
        companyName: cr.company.name,
        companyCode: cr.company.code,
        roleId: cr.roleId,
        roleName: cr.role.name,
        roleCode: cr.role.code,
        isPrimary: cr.isPrimary,
      })),
      activeCompanyId: primaryRole?.companyId || null,
      roleCode: primaryRole?.role.code || null,
    };
  }

  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        companyRoles: {
          include: { company: true, role: true },
        },
      },
    });

    if (!user) throw new AppError(404, "User not found");

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      lastLoginAt: user.lastLoginAt,
      companyRoles: user.companyRoles.map((cr) => ({
        companyId: cr.companyId,
        companyName: cr.company.name,
        companyCode: cr.company.code,
        roleId: cr.roleId,
        roleName: cr.role.name,
        roleCode: cr.role.code,
        isPrimary: cr.isPrimary,
      })),
    };
  }

  async switchCompany(userId: string, companyId: string) {
    const companyRole = await prisma.userCompanyRole.findFirst({
      where: { userId, companyId },
      include: { role: true, company: true },
    });

    if (!companyRole) {
      throw new AppError(403, "No access to this company");
    }

    return {
      companyId: companyRole.companyId,
      companyName: companyRole.company.name,
      roleCode: companyRole.role.code,
      roleName: companyRole.role.name,
    };
  }
}

export const authService = new AuthService();
