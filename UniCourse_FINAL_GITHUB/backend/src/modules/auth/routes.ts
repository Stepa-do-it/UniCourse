import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../../prisma.js";
import { jsonSafe } from "../../utils/serialize.js";
import { requireAuth } from "../../middleware/auth.js";
import type { AuthRequest } from "../../types.js";

export const authRouter = Router();
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Проверьте email и пароль" });
  const email = parsed.data.email.toLowerCase();
  const user = await prisma.user.findFirst({ where: { email, isActive: true } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return res.status(401).json({ message: "Неверный email или пароль" });
  }
  const payload = {
    id: user.id.toString(),
    organizationId: user.organizationId.toString(),
    role: user.role,
    fullName: user.fullName,
    email: user.email,
  };
  const token = jwt.sign(payload, process.env.JWT_SECRET || "dev-secret", {
    expiresIn: (process.env.JWT_EXPIRES_IN || "12h") as SignOptions["expiresIn"],
  });
  res.json({ token, user: payload });
});

authRouter.get("/me", requireAuth, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: BigInt(req.user!.id) },
    select: { id: true, fullName: true, email: true, role: true, organizationId: true, isActive: true },
  });
  if (!user?.isActive) return res.status(401).json({ message: "Пользователь неактивен" });
  res.json(jsonSafe(user));
});
