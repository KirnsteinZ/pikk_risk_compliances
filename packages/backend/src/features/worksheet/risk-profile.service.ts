import prisma from "../../infrastructure/prisma";
import { AppError } from "../../middleware/error";
import { RISK_TYPES, STATUS } from "../../types";

export class RiskProfileService {
  async list(period?: string, status?: string) {
    const where = {
      ...(period ? { period } : {}),
      ...(status ? { status } : {}),
    };
    return prisma.worksheetRiskProfile.findMany({
      where,
      include: {
        scores: { orderBy: { riskType: "asc" } },
        adjustments: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async getById(id: string) {
    const rp = await prisma.worksheetRiskProfile.findUnique({
      where: { id },
      include: {
        scores: { orderBy: { riskType: "asc" } },
        adjustments: true,
      },
    });
    if (!rp) throw new AppError(404, "Worksheet Risk Profile not found");
    return rp;
  }

  async generate(period: string, userId: string) {
    const riskProfile = await prisma.worksheetRiskProfile.create({
      data: {
        period,
        status: STATUS.DRAFT,
        createdBy: userId,
      },
    });

    const scores = [];
    for (const riskType of RISK_TYPES) {
      const companies = await prisma.company.findMany({ where: { isActive: true } });

      for (const company of companies) {
        const publishedSource = await prisma.worksheetSourceData.findFirst({
          where: { companyId: company.id, riskType, period, status: STATUS.PUBLISHED },
          include: { inherentValues: true, kpmrValues: true },
        });

        let inherentScore: number | null = null;
        let inherentRating: number | null = null;
        let kpmrScore: number | null = null;
        let kpmrRating: number | null = null;
        let picStatus = "IN_PROGRESS";

        if (publishedSource) {
          picStatus = "SUCCESS";
          const inherentValues = publishedSource.inherentValues;
          if (inherentValues.length > 0) {
            const numericValues = inherentValues
              .filter((v) => v.value !== null)
              .map((v) => v.value!);
            if (numericValues.length > 0) {
              inherentScore = numericValues.reduce((a, b) => a + b, 0) / numericValues.length;
            }
            inherentRating = this.scoreToRating(inherentScore);
          }

          const kpmrValues = publishedSource.kpmrValues;
          if (kpmrValues.length > 0) {
            const ratings = kpmrValues
              .filter((v) => v.rating !== null)
              .map((v) => v.rating!);
            if (ratings.length > 0) {
              kpmrScore = ratings.reduce((a, b) => a + b, 0) / ratings.length;
            }
            kpmrRating = this.scoreToRating(kpmrScore);
          }
        }

        const matrix = await prisma.parameterMatrixProfilRisiko.findFirst({
          where: { riskType, status: STATUS.PUBLISHED },
          orderBy: { effectiveFrom: "desc" },
        });

        let compositeScore: number | null = null;
        let compositeRating: number | null = null;
        if (inherentScore !== null && kpmrScore !== null && matrix) {
          compositeScore = inherentScore * matrix.inherentWeight + kpmrScore * matrix.kpmrWeight;
          compositeRating = this.scoreToRating(compositeScore);
        }

        const score = await prisma.worksheetRiskProfileScore.create({
          data: {
            worksheetRiskProfileId: riskProfile.id,
            riskType,
            companyId: company.id,
            companyName: company.name,
            inherentScore,
            inherentRating,
            kpmrScore,
            kpmrRating,
            compositeScore,
            compositeRating,
            finalRating: compositeRating,
            picStatus,
          },
        });
        scores.push(score);
      }
    }

    return prisma.worksheetRiskProfile.findUnique({
      where: { id: riskProfile.id },
      include: { scores: { orderBy: { riskType: "asc" } }, adjustments: true },
    });
  }

  async recalculate(id: string, riskType?: string) {
    const rp = await prisma.worksheetRiskProfile.findUnique({ where: { id } });
    if (!rp) throw new AppError(404, "Risk Profile not found");
    if (rp.status === STATUS.PUBLISHED) throw new AppError(400, "Cannot recalculate published profile");

    const riskTypes = riskType ? [riskType] : [...RISK_TYPES];

    for (const rt of riskTypes) {
      await prisma.worksheetRiskProfileScore.deleteMany({
        where: { worksheetRiskProfileId: id, riskType: rt },
      });

      const companies = await prisma.company.findMany({ where: { isActive: true } });
      for (const company of companies) {
        const publishedSource = await prisma.worksheetSourceData.findFirst({
          where: { companyId: company.id, riskType: rt, period: rp.period, status: STATUS.PUBLISHED },
          include: { inherentValues: true, kpmrValues: true },
        });

        let inherentScore: number | null = null;
        let inherentRating: number | null = null;
        let kpmrScore: number | null = null;
        let kpmrRating: number | null = null;
        let picStatus = "IN_PROGRESS";

        if (publishedSource) {
          picStatus = "SUCCESS";
          const numericValues = publishedSource.inherentValues
            .filter((v) => v.value !== null)
            .map((v) => v.value!);
          if (numericValues.length > 0) {
            inherentScore = numericValues.reduce((a, b) => a + b, 0) / numericValues.length;
          }
          inherentRating = this.scoreToRating(inherentScore);

          const ratings = publishedSource.kpmrValues
            .filter((v) => v.rating !== null)
            .map((v) => v.rating!);
          if (ratings.length > 0) {
            kpmrScore = ratings.reduce((a, b) => a + b, 0) / ratings.length;
          }
          kpmrRating = this.scoreToRating(kpmrScore);
        }

        const matrix = await prisma.parameterMatrixProfilRisiko.findFirst({
          where: { riskType: rt, status: STATUS.PUBLISHED },
          orderBy: { effectiveFrom: "desc" },
        });

        let compositeScore: number | null = null;
        let compositeRating: number | null = null;
        if (inherentScore !== null && kpmrScore !== null && matrix) {
          compositeScore = inherentScore * matrix.inherentWeight + kpmrScore * matrix.kpmrWeight;
          compositeRating = this.scoreToRating(compositeScore);
        }

        await prisma.worksheetRiskProfileScore.create({
          data: {
            worksheetRiskProfileId: id,
            riskType: rt,
            companyId: company.id,
            companyName: company.name,
            inherentScore,
            inherentRating,
            kpmrScore,
            kpmrRating,
            compositeScore,
            compositeRating,
            finalRating: compositeRating,
            picStatus,
          },
        });
      }
    }

    return this.getById(id);
  }

  async addAdjustment(
    id: string,
    data: {
      riskType: string;
      companyId?: string;
      dimension: string;
      originalValue: number;
      adjustedValue: number;
      reason?: string;
    },
    userId: string
  ) {
    const rp = await prisma.worksheetRiskProfile.findUnique({ where: { id } });
    if (!rp) throw new AppError(404, "Risk Profile not found");
    if (rp.status === STATUS.PUBLISHED) throw new AppError(400, "Cannot adjust published profile");

    return prisma.worksheetRiskProfileAdjustment.create({
      data: {
        worksheetRiskProfileId: id,
        riskType: data.riskType,
        companyId: data.companyId,
        dimension: data.dimension,
        originalValue: data.originalValue,
        adjustedValue: data.adjustedValue,
        reason: data.reason,
        adjustedBy: userId,
      },
    });
  }

  async updateStatus(id: string, status: string) {
    return prisma.worksheetRiskProfile.update({
      where: { id },
      data: { status },
      include: { scores: true, adjustments: true },
    });
  }

  async deleteDraft(id: string) {
    const rp = await prisma.worksheetRiskProfile.findUnique({ where: { id } });
    if (!rp) throw new AppError(404, "Risk Profile not found");
    if (rp.status !== STATUS.DRAFT) throw new AppError(400, "Can only delete draft profiles");
    await prisma.worksheetRiskProfile.delete({ where: { id } });
  }

  async getPicStatus(id: string, riskType: string) {
    const scores = await prisma.worksheetRiskProfileScore.findMany({
      where: { worksheetRiskProfileId: id, riskType },
    });
    const success = scores.filter((s) => s.picStatus === "SUCCESS");
    const inProgress = scores.filter((s) => s.picStatus === "IN_PROGRESS");
    return {
      total: scores.length,
      success: success.length,
      inProgress: inProgress.length,
      allPublished: inProgress.length === 0,
      missingCompanies: inProgress.map((s) => ({
        companyId: s.companyId,
        companyName: s.companyName,
      })),
    };
  }

  private scoreToRating(score: number | null): number | null {
    if (score === null) return null;
    if (score >= 4.5) return 5;
    if (score >= 3.5) return 4;
    if (score >= 2.5) return 3;
    if (score >= 1.5) return 2;
    return 1;
  }
}

export const riskProfileService = new RiskProfileService();
