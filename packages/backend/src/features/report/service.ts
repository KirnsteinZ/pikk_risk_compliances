import prisma from "../../infrastructure/prisma";
import { AppError } from "../../middleware/error";
import { RISK_TYPES, STATUS } from "../../types";

export class ReportService {
  async list(period?: string, status?: string) {
    const where = {
      ...(period ? { period } : {}),
      ...(status ? { status } : {}),
    };
    return prisma.reportProfilRisiko.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
  }

  async getById(id: string) {
    const report = await prisma.reportProfilRisiko.findUnique({
      where: { id },
    });
    if (!report) throw new AppError(404, "Report not found");
    return report;
  }

  async generateFromRiskProfile(worksheetRiskProfileId: string) {
    const rp = await prisma.worksheetRiskProfile.findUnique({
      where: { id: worksheetRiskProfileId },
      include: {
        scores: true,
        adjustments: true,
      },
    });

    if (!rp) throw new AppError(404, "Worksheet Risk Profile not found");

    const reportData: Record<string, unknown> = {
      period: rp.period,
      generatedFrom: worksheetRiskProfileId,
      riskSummary: [] as Record<string, unknown>[],
    };

    const riskSummary: Record<string, unknown>[] = [];

    for (const riskType of RISK_TYPES) {
      const scores = rp.scores.filter((s) => s.riskType === riskType);
      const adjustments = rp.adjustments.filter((a) => a.riskType === riskType);

      const companyScores = scores.map((s) => {
        const adj = adjustments.filter((a) => a.companyId === s.companyId);
        return {
          companyId: s.companyId,
          companyName: s.companyName,
          inherentScore: s.inherentScore,
          inherentRating: s.inherentRating,
          kpmrScore: s.kpmrScore,
          kpmrRating: s.kpmrRating,
          compositeScore: s.compositeScore,
          compositeRating: s.compositeRating,
          finalRating: s.finalRating,
          picStatus: s.picStatus,
          adjustments: adj.map((a) => ({
            dimension: a.dimension,
            originalValue: a.originalValue,
            adjustedValue: a.adjustedValue,
            reason: a.reason,
          })),
        };
      });

      const avgInherent = this.average(scores.map((s) => s.inherentScore).filter((v): v is number => v !== null));
      const avgKpmr = this.average(scores.map((s) => s.kpmrScore).filter((v): v is number => v !== null));
      const avgComposite = this.average(scores.map((s) => s.compositeScore).filter((v): v is number => v !== null));

      riskSummary.push({
        riskType,
        averageInherentScore: avgInherent,
        averageInherentRating: this.scoreToRating(avgInherent),
        averageKpmrScore: avgKpmr,
        averageKpmrRating: this.scoreToRating(avgKpmr),
        averageCompositeScore: avgComposite,
        averageCompositeRating: this.scoreToRating(avgComposite),
        totalCompanies: scores.length,
        publishedCompanies: scores.filter((s) => s.picStatus === "SUCCESS").length,
        companyScores,
      });
    }

    reportData.riskSummary = riskSummary;

    const report = await prisma.reportProfilRisiko.create({
      data: {
        period: rp.period,
        status: STATUS.DRAFT,
        sourceWorksheetRiskProfileId: worksheetRiskProfileId,
        data: reportData as object,
      },
    });

    return report;
  }

  async updateStatus(id: string, status: string) {
    return prisma.reportProfilRisiko.update({
      where: { id },
      data: { status },
    });
  }

  async addAdjustment(data: {
    reportId: string;
    riskType: string;
    dimension: string;
    originalValue: number;
    adjustedValue: number;
    reason?: string;
  }) {
    return prisma.reportAdjustment.create({ data });
  }

  async getAdjustments(reportId: string) {
    return prisma.reportAdjustment.findMany({
      where: { reportId },
      orderBy: { createdAt: "asc" },
    });
  }

  private average(values: number[]): number | null {
    if (values.length === 0) return null;
    return values.reduce((a, b) => a + b, 0) / values.length;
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

export const reportService = new ReportService();
