import { Router, Request, Response } from "express";
import { authService } from "./service";
import { requireAuth } from "../../middleware/auth";
import { ApiResponse } from "../../types";

const router = Router();

router.post("/login", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ success: false, message: "Username and password required" });
      return;
    }

    const result = await authService.login(username, password);
    req.session.userId = result.user.id;
    req.session.activeCompanyId = result.activeCompanyId || undefined;
    req.session.roleCode = result.roleCode || undefined;

    res.json({ success: true, data: result });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/logout", (req: Request, res: Response<ApiResponse>) => {
  req.session.destroy((err) => {
    if (err) {
      res.status(500).json({ success: false, message: "Logout failed" });
      return;
    }
    res.json({ success: true, message: "Logged out" });
  });
});

router.get("/me", requireAuth, async (req: Request, res: Response<ApiResponse>) => {
  try {
    const profile = await authService.getProfile(req.userId!);
    res.json({ success: true, data: profile });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/switch-company", requireAuth, async (req: Request, res: Response<ApiResponse>) => {
  try {
    const { companyId } = req.body;
    const result = await authService.switchCompany(req.userId!, companyId);
    req.session.activeCompanyId = result.companyId;
    req.session.roleCode = result.roleCode;
    res.json({ success: true, data: result });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

export default router;
