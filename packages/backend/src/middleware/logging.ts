import { Request, Response, NextFunction } from "express";
import prisma from "../infrastructure/prisma";
import logger from "../infrastructure/logger";

export function loggingMiddleware(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  const originalSend = res.send;

  res.send = function (body) {
    const duration = Date.now() - start;
    logger.info(`${req.method} ${req.path} ${res.statusCode} ${duration}ms`);

    prisma.middlewareLog.create({
      data: {
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        duration,
        userId: req.session?.userId || null,
      },
    }).catch((err: Error) => logger.error("Failed to log request", err));

    return originalSend.call(this, body);
  };

  next();
}
