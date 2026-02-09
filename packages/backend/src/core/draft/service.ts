import prisma from "../../infrastructure/prisma";
import { AppError } from "../../middleware/error";

export class DraftService {
  async list(userId: string, entityType?: string) {
    return prisma.draft.findMany({
      where: { userId, ...(entityType ? { entityType } : {}) },
      orderBy: { updatedAt: "desc" },
    });
  }

  async getById(id: string) {
    const draft = await prisma.draft.findUnique({ where: { id } });
    if (!draft) throw new AppError(404, "Draft not found");
    return draft;
  }

  async save(userId: string, entityType: string, data: Record<string, unknown>, entityId?: string) {
    const existing = entityId
      ? await prisma.draft.findFirst({ where: { userId, entityType, entityId } })
      : null;

    if (existing) {
      return prisma.draft.update({
        where: { id: existing.id },
        data: { data: data as object },
      });
    }

    return prisma.draft.create({
      data: { userId, entityType, entityId, data: data as object },
    });
  }

  async delete(id: string, userId: string) {
    const draft = await prisma.draft.findUnique({ where: { id } });
    if (!draft) throw new AppError(404, "Draft not found");
    if (draft.userId !== userId) throw new AppError(403, "Not authorized to delete this draft");
    await prisma.draft.delete({ where: { id } });
  }
}

export const draftService = new DraftService();
