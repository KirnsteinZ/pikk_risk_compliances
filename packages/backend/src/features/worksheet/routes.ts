import { Router, Request, Response } from "express";
import { dataSourceService } from "./datasource.service";
import { consolidatedService } from "./consolidated.service";
import { riskProfileService } from "./risk-profile.service";
import { requireAuth } from "../../middleware/auth";
import { ApiResponse } from "../../types";

const router = Router();
router.use(requireAuth);

router.get("/data-source", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const { companyId, riskType, period, status } = req.query;
    const data = await dataSourceService.list(
      companyId as string,
      riskType as string,
      period as string,
      status as string
    );
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/data-source/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await dataSourceService.getById(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/data-source", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await dataSourceService.create(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/data-source/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await dataSourceService.update(req.params.id, req.body);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/data-source/:id/inherent-values", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await dataSourceService.updateInherentValues(req.params.id, req.body.values);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/data-source/:id/kpmr-values", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await dataSourceService.updateKpmrValues(req.params.id, req.body.values);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.delete("/data-source/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    await dataSourceService.delete(req.params.id);
    res.json({ success: true, message: "Data Source deleted" });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/consolidated", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const { riskType, period } = req.query;
    const data = await consolidatedService.list(riskType as string, period as string);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/consolidated/generate", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const { riskType, period } = req.body;
    const data = await consolidatedService.generate(riskType, period);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/risk-profile", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const { period, status } = req.query;
    const data = await riskProfileService.list(period as string, status as string);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/risk-profile/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await riskProfileService.getById(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/risk-profile/generate", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const { period } = req.body;
    const data = await riskProfileService.generate(period, req.userId!);
    res.status(201).json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/risk-profile/:id/recalculate", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const { riskType } = req.body;
    const data = await riskProfileService.recalculate(req.params.id, riskType);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/risk-profile/:id/adjustment", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await riskProfileService.addAdjustment(req.params.id, req.body, req.userId!);
    res.status(201).json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/risk-profile/:id/status", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await riskProfileService.updateStatus(req.params.id, req.body.status);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.delete("/risk-profile/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    await riskProfileService.deleteDraft(req.params.id);
    res.json({ success: true, message: "Risk Profile draft deleted" });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/risk-profile/:id/pic-status/:riskType", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await riskProfileService.getPicStatus(req.params.id, req.params.riskType);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

export default router;
