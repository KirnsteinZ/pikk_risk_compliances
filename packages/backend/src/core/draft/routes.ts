import { Router, Request, Response } from "express";
import { draftService } from "./service";
import { requireAuth } from "../../middleware/auth";
import { ApiResponse } from "../../types";

const router = Router();
router.use(requireAuth);

router.get("/", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const drafts = await draftService.list(req.userId!, req.query.entityType as string);
    res.json({ success: true, data: drafts });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const draft = await draftService.getById(req.params.id);
    res.json({ success: true, data: draft });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const { entityType, data, entityId } = req.body;
    const draft = await draftService.save(req.userId!, entityType, data, entityId);
    res.status(201).json({ success: true, data: draft });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.delete("/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    await draftService.delete(req.params.id, req.userId!);
    res.json({ success: true, message: "Draft deleted" });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

export default router;
