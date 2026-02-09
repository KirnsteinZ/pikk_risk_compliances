import { Router, Request, Response } from "express";
import { approvalService } from "./service";
import { requireAuth } from "../../middleware/auth";
import { ApiResponse } from "../../types";

const router = Router();
router.use(requireAuth);

router.get("/definitions", async (_req: Request, res: Response<ApiResponse>) => {
  try {
    const defs = await approvalService.getDefinitions();
    res.json({ success: true, data: defs });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/definitions/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const def = await approvalService.getDefinitionById(req.params.id);
    res.json({ success: true, data: def });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/definitions", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const def = await approvalService.createDefinition(req.body);
    res.status(201).json({ success: true, data: def });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/definitions/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const def = await approvalService.updateDefinition(req.params.id, req.body);
    res.json({ success: true, data: def });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/submit", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const { entityType, entityId, orgType } = req.body;
    const instance = await approvalService.submit(entityType, entityId, req.userId!, orgType);
    res.status(201).json({ success: true, data: instance });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/:instanceId/approve", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const result = await approvalService.approve(req.params.instanceId, req.userId!, req.body.comment);
    res.json({ success: true, data: result });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/:instanceId/reject", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const result = await approvalService.reject(req.params.instanceId, req.userId!, req.body.comment);
    res.json({ success: true, data: result });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/:instanceId/return", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const result = await approvalService.returnToMaker(req.params.instanceId, req.userId!, req.body.comment);
    res.json({ success: true, data: result });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/entity/:entityType/:entityId", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const instances = await approvalService.getInstancesByEntity(req.params.entityType, req.params.entityId);
    res.json({ success: true, data: instances });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

export default router;
