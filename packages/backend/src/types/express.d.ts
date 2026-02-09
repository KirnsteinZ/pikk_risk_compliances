import "express-session";

declare module "express-session" {
  interface SessionData {
    userId: string;
    activeCompanyId: string;
    roleCode: string;
  }
}

declare module "express" {
  interface Request {
    userId?: string;
    activeCompanyId?: string;
    roleCode?: string;
  }
}
