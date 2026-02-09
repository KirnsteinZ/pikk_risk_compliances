import { Router, Request, Response } from "express";
import { rolePermissionService } from "./service";
import { requireAuth, requireRole } from "../../middleware/auth";
import { ApiResponse } from "../../types";

const router = Router();
router.use(requireAuth);

router.get("/roles", async (_req: Request, res: Response<ApiResponse>) => {
  try {
    const roles = await rolePermissionService.listRoles();
    res.json({ success: true, data: roles });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/roles/:id", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const role = await rolePermissionService.getRoleById(req.params.id);
    res.json({ success: true, data: role });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/roles", requireRole("ADMIN"), async (req: Request, res: Response<ApiResponse>) => {
  try {
    const role = await rolePermissionService.createRole(req.body);
    res.status(201).json({ success: true, data: role });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/roles/:id", requireRole("ADMIN"), async (req: Request, res: Response<ApiResponse>) => {
  try {
    const role = await rolePermissionService.updateRole(req.params.id, req.body);
    res.json({ success: true, data: role });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.get("/users", async (req: Request, res: Response<ApiResponse>) => {
  try {
    const { page, limit, search } = req.query;
    const result = await rolePermissionService.listUsers(
      Number(page) || 1,
      Number(limit) || 20,
      search as string
    );
    res.json({ success: true, data: result });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.post("/users", requireRole("ADMIN"), async (req: Request, res: Response<ApiResponse>) => {
  try {
    const user = await rolePermissionService.createUser(req.body);
    res.status(201).json({ success: true, data: user });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/users/:id", requireRole("ADMIN"), async (req: Request, res: Response<ApiResponse>) => {
  try {
    const user = await rolePermissionService.updateUser(req.params.id, req.body);
    res.json({ success: true, data: user });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.put("/users/:id/company-roles", requireRole("ADMIN"), async (req: Request, res: Response<ApiResponse>) => {
  try {
    const roles = await rolePermissionService.updateUserCompanyRoles(req.params.id, req.body.companyRoles);
    res.json({ success: true, data: roles });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

router.delete("/users/:id", requireRole("ADMIN"), async (req: Request, res: Response<ApiResponse>) => {
  try {
    await rolePermissionService.deleteUser(req.params.id);
    res.json({ success: true, message: "User deleted" });
  } catch (err) {
    const error = err as Error & { statusCode?: number };
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
});

export default router;
