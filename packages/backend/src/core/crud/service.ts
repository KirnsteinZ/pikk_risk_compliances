import prisma from "../../infrastructure/prisma";

export class ActivityLogService {
  async log(userId: string, entityType: string, entityId: string, action: string, details?: Record<string, unknown>, ipAddress?: string) {
    return prisma.activityLog.create({
      data: {
        userId,
        entityType,
        entityId,
        action,
        details: details as object,
        ipAddress,
      },
    });
  }

  async list(entityType?: string, entityId?: string, page = 1, limit = 20) {
    const where = {
      ...(entityType ? { entityType } : {}),
      ...(entityId ? { entityId } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.activityLog.findMany({
        where,
        include: { user: { select: { fullName: true, username: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.activityLog.count({ where }),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }
}

export const activityLogService = new ActivityLogService();
