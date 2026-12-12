import type { Request, Response, NextFunction } from "express";
import { AuthService, type JwtUserPayload } from "../services/authService.js";

export interface AuthenticatedRequest extends Request {
  authUser?: JwtUserPayload;
}

const authService = new AuthService();

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    req.authUser = authService.verifyToken(token);
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.authUser) {
    return res.status(401).json({ error: "Authentication required" });
  }
  if (req.authUser.role !== "ADMIN") {
    return res.status(403).json({ error: "Admin access required" });
  }
  return next();
}
