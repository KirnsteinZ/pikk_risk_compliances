import { Router, Request, Response } from "express";
import { reportService } from "./service";
import { requireAuth } from "../../middleware/auth";
import { ApiResponse } from "../../types";

const router = Router();
router.use(requireAuth);

router.get("/", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const { period, status } = req.query;
    const data = await reportService.list(period as string, status as string);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await reportService.getById(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/generate", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const { worksheetRiskProfileId } = req.body;
    const data = await reportService.generateFromRiskProfile(worksheetRiskProfileId);
    res.status(201).json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/:id/status", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await reportService.updateStatus(req.params.id, req.body.status);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/:id/adjustment", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await reportService.addAdjustment({
      reportId: req.params.id,
      ...req.body,
    });
    res.status(201).json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/:id/adjustments", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const data = await reportService.getAdjustments(req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

export default router;
