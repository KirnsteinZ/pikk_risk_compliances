import express, { RequestHandler } from "express";
import session from "express-session";
import cors from "cors";
import connectPgSimple from "connect-pg-simple";
import { loggingMiddleware } from "./middleware/logging";
import { errorHandler } from "./middleware/error";
import authRoutes from "./core/auth/routes";
import rolePermissionRoutes from "./core/role-permission/routes";
import approvalRoutes from "./core/approval/routes";
import draftRoutes from "./core/draft/routes";
import notificationRoutes from "./core/notification/routes";
import parameterRoutes from "./features/parameter/routes";
import worksheetRoutes from "./features/worksheet/routes";
import reportRoutes from "./features/report/routes";
import logger from "./infrastructure/logger";
import "./types/express.d";

const app = express();
const PORT = process.env.PORT || 4000;

const PgSession = connectPgSimple(session);

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true,
}));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

const sessionMiddleware = session({
  store: new PgSession({
    conString: process.env.DATABASE_URL,
    tableName: "session",
    createTableIfMissing: true,
  }),
  secret: process.env.SESSION_SECRET || "fsis-secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 8 * 60 * 60 * 1000,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  },
});
app.use(sessionMiddleware as unknown as RequestHandler);

app.use(loggingMiddleware);

app.get("/api/health", (_req, res) => {
  res.json({ success: true, message: "FSIS API is running", version: "1.0.0" });
});

app.use("/api/auth", authRoutes);
app.use("/api/config", rolePermissionRoutes);
app.use("/api/approval", approvalRoutes);
app.use("/api/drafts", draftRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/parameter", parameterRoutes);
app.use("/api/worksheet", worksheetRoutes);
app.use("/api/report", reportRoutes);

app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`FSIS Backend running on port ${PORT}`);
});

export default app;
