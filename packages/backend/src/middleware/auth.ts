import { Request, Response, NextFunction } from "express";
import { ApiResponse } from "../types";

export function requireAuth(req: Request, res: Response<ApiResponse>, next: NextFunction): void {
  if (!req.session.userId) {
    res.status(401).json({ success: false, message: "Authentication required" });
    return;
  }
  req.userId = req.session.userId;
  req.activeCompanyId = req.session.activeCompanyId;
  req.roleCode = req.session.roleCode;
  next();
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response<ApiResponse>, next: NextFunction): void => {
    if (!req.roleCode || !roles.includes(req.roleCode)) {
      res.status(403).json({ success: false, message: "Insufficient permissions" });
      return;
    }
    next();
  };
}
