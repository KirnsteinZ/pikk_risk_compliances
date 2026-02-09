import prisma from "../../infrastructure/prisma";
import { AppError } from "../../middleware/error";
import { STATUS } from "../../types";

export class ApprovalService {
  async getDefinitions() {
    return prisma.approvalWorkflowDefinition.findMany({
      include: { stages: { orderBy: { stageOrder: "asc" }, include: { role: true } } },
      orderBy: { entityType: "asc" },
    });
  }

  async getDefinitionById(id: string) {
    const def = await prisma.approvalWorkflowDefinition.findUnique({
      where: { id },
      include: { stages: { orderBy: { stageOrder: "asc" }, include: { role: true } } },
    });
    if (!def) throw new AppError(404, "Workflow definition not found");
    return def;
  }

  async createDefinition(data: {
    entityType: string;
    orgType?: string;
    name: string;
    description?: string;
    stages: { stageOrder: number; name: string; roleId: string; action: string }[];
  }) {
    return prisma.approvalWorkflowDefinition.create({
      data: {
        entityType: data.entityType,
        orgType: data.orgType,
        name: data.name,
        description: data.description,
        stages: { create: data.stages },
      },
      include: { stages: { orderBy: { stageOrder: "asc" }, include: { role: true } } },
    });
  }

  async updateDefinition(id: string, data: { name?: string; description?: string; isActive?: boolean }) {
    return prisma.approvalWorkflowDefinition.update({
      where: { id },
      data,
      include: { stages: { orderBy: { stageOrder: "asc" }, include: { role: true } } },
    });
  }

  async resolveDefinition(entityType: string, orgType?: string) {
    const def = await prisma.approvalWorkflowDefinition.findFirst({
      where: {
        entityType,
        orgType: orgType || null,
        isActive: true,
      },
      include: { stages: { orderBy: { stageOrder: "asc" }, include: { role: true } } },
    });

    if (!def) {
      const fallback = await prisma.approvalWorkflowDefinition.findFirst({
        where: { entityType, orgType: null, isActive: true },
        include: { stages: { orderBy: { stageOrder: "asc" }, include: { role: true } } },
      });
      if (!fallback) throw new AppError(404, `No workflow definition found for ${entityType}`);
      return fallback;
    }
    return def;
  }

  async submit(entityType: string, entityId: string, userId: string, orgType?: string) {
    const definition = await this.resolveDefinition(entityType, orgType);

    const existing = await prisma.approvalWorkflowInstance.findFirst({
      where: { entityType, entityId, status: { in: [STATUS.SUBMITTED, STATUS.CHECKED] } },
    });
    if (existing) throw new AppError(400, "Entity already has a pending approval");

    return prisma.approvalWorkflowInstance.create({
      data: {
        definitionId: definition.id,
        entityType,
        entityId,
        currentStage: 1,
        status: STATUS.SUBMITTED,
        actions: {
          create: {
            userId,
            action: "SUBMIT",
            stage: 0,
          },
        },
      },
      include: { actions: true },
    });
  }

  async approve(instanceId: string, userId: string, comment?: string) {
    const instance = await prisma.approvalWorkflowInstance.findUnique({
      where: { id: instanceId },
      include: {
        definition: { include: { stages: { orderBy: { stageOrder: "asc" } } } },
      },
    });

    if (!instance) throw new AppError(404, "Approval instance not found");
    if (instance.status === STATUS.PUBLISHED || instance.status === STATUS.REJECTED) {
      throw new AppError(400, "Approval already finalized");
    }

    const totalStages = instance.definition.stages.length;
    const isLastStage = instance.currentStage >= totalStages;

    const newStatus = isLastStage ? STATUS.PUBLISHED : STATUS.CHECKED;
    const newStage = isLastStage ? instance.currentStage : instance.currentStage + 1;

    const updated = await prisma.approvalWorkflowInstance.update({
      where: { id: instanceId },
      data: {
        currentStage: newStage,
        status: newStatus,
        actions: {
          create: {
            userId,
            action: "APPROVE",
            stage: instance.currentStage,
            comment,
          },
        },
      },
      include: { actions: true },
    });

    return { instance: updated, isPublished: isLastStage };
  }

  async reject(instanceId: string, userId: string, comment?: string) {
    const instance = await prisma.approvalWorkflowInstance.findUnique({ where: { id: instanceId } });
    if (!instance) throw new AppError(404, "Approval instance not found");

    return prisma.approvalWorkflowInstance.update({
      where: { id: instanceId },
      data: {
        status: STATUS.REJECTED,
        actions: {
          create: {
            userId,
            action: "REJECT",
            stage: instance.currentStage,
            comment,
          },
        },
      },
      include: { actions: true },
    });
  }

  async returnToMaker(instanceId: string, userId: string, comment?: string) {
    const instance = await prisma.approvalWorkflowInstance.findUnique({ where: { id: instanceId } });
    if (!instance) throw new AppError(404, "Approval instance not found");

    return prisma.approvalWorkflowInstance.update({
      where: { id: instanceId },
      data: {
        currentStage: 0,
        status: STATUS.RETURNED,
        actions: {
          create: {
            userId,
            action: "RETURN",
            stage: instance.currentStage,
            comment,
          },
        },
      },
      include: { actions: true },
    });
  }

  async getInstancesByEntity(entityType: string, entityId: string) {
    return prisma.approvalWorkflowInstance.findMany({
      where: { entityType, entityId },
      include: {
        actions: { include: { user: { select: { fullName: true } } }, orderBy: { createdAt: "asc" } },
        definition: { include: { stages: { orderBy: { stageOrder: "asc" }, include: { role: true } } } },
      },
      orderBy: { createdAt: "desc" },
    });
  }
}

export const approvalService = new ApprovalService();
