import { Router, Request, Response } from "express";
import { notificationService } from "./service";
import { requireAuth } from "../../middleware/auth";
import { ApiResponse } from "../../types";

const router = Router();
router.use(requireAuth);

router.get("/", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const unreadOnly = req.query.unreadOnly === "true";
    const notifications = await notificationService.list(req.userId!, unreadOnly);
    res.json({ success: true, data: notifications });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/unread-count", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const count = await notificationService.getUnreadCount(req.userId!);
    res.json({ success: true, data: { count } });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/:id/read", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const notification = await notificationService.markAsRead(req.params.id);
    res.json({ success: true, data: notification });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/read-all", async (req: Request, res: Response<ApiResponse>) => {
  try {
    await notificationService.markAllAsRead(req.userId!);
    res.json({ success: true, message: "All notifications marked as read" });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

export default router;
