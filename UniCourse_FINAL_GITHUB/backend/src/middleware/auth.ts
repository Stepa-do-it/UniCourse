import type { NextFunction, Response } from "express";
import jwt from "jsonwebtoken";
import type { AuthRequest, AuthUser } from "../types.js";

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return res.status(401).json({ message: "Требуется авторизация" });
  try {
    const token = header.slice(7);
    req.user = jwt.verify(token, process.env.JWT_SECRET || "dev-secret") as AuthUser;
    next();
  } catch {
    res.status(401).json({ message: "Сессия истекла или токен недействителен" });
  }
}

export function requireRole(role: "MANAGER" | "EMPLOYEE") {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.user?.role !== role) return res.status(403).json({ message: "Недостаточно прав" });
    next();
  };
}
