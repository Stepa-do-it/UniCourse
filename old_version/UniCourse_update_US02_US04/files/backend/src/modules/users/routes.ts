import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../prisma.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import type { AuthRequest } from "../../types.js";
import { jsonSafe } from "../../utils/serialize.js";

export const usersRouter = Router();
usersRouter.use(requireAuth, requireRole("MANAGER"));

const createUserSchema = z.object({
  fullName: z.string().trim().min(2, "Укажите ФИО").max(200),
  email: z.string().trim().email("Некорректный email").transform((v) => v.toLowerCase()),
  role: z.enum(["EMPLOYEE", "MANAGER"]).default("EMPLOYEE"),
  password: z.string().min(6, "Пароль должен содержать минимум 6 символов").max(100),
});

const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(200).optional(),
  email: z.string().trim().email().transform((v) => v.toLowerCase()).optional(),
  role: z.enum(["EMPLOYEE", "MANAGER"]).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(6).max(100).optional(),
});

usersRouter.get("/", async (req: AuthRequest, res) => {
  const users = await prisma.user.findMany({
    where: { organizationId: BigInt(req.user!.organizationId) },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      _count: { select: { assignments: true } },
    },
    orderBy: [{ isActive: "desc" }, { fullName: "asc" }],
  });
  res.json(jsonSafe(users));
});

usersRouter.get("/employees", async (req: AuthRequest, res) => {
  const users = await prisma.user.findMany({
    where: { organizationId: BigInt(req.user!.organizationId), role: "EMPLOYEE", isActive: true },
    select: { id: true, fullName: true, email: true },
    orderBy: { fullName: "asc" },
  });
  res.json(jsonSafe(users));
});

usersRouter.post("/", async (req: AuthRequest, res) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || "Проверьте данные" });

  const organizationId = BigInt(req.user!.organizationId);
  const exists = await prisma.user.findFirst({ where: { organizationId, email: parsed.data.email } });
  if (exists) return res.status(409).json({ message: "Пользователь с таким email уже существует в компании" });

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await prisma.user.create({
    data: {
      organizationId,
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      role: parsed.data.role,
      passwordHash,
      isActive: true,
    },
    select: { id: true, fullName: true, email: true, role: true, isActive: true, createdAt: true },
  });
  res.status(201).json(jsonSafe(user));
});

usersRouter.put("/:id", async (req: AuthRequest, res) => {
  const parsed = updateUserSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || "Проверьте данные" });

  const organizationId = BigInt(req.user!.organizationId);
  const id = BigInt(req.params.id);
  const current = await prisma.user.findFirst({ where: { id, organizationId } });
  if (!current) return res.status(404).json({ message: "Пользователь не найден" });

  // Нельзя случайно отключить самого себя и потерять доступ к панели.
  if (String(id) === String(req.user!.id) && parsed.data.isActive === false) {
    return res.status(400).json({ message: "Нельзя деактивировать собственную учётную запись" });
  }
  if (String(id) === String(req.user!.id) && parsed.data.role && parsed.data.role !== "MANAGER") {
    return res.status(400).json({ message: "Нельзя снять роль менеджера с собственной учётной записи" });
  }

  if (parsed.data.email && parsed.data.email !== current.email) {
    const duplicate = await prisma.user.findFirst({ where: { organizationId, email: parsed.data.email, NOT: { id } } });
    if (duplicate) return res.status(409).json({ message: "Пользователь с таким email уже существует в компании" });
  }

  const data: any = {};
  if (parsed.data.fullName !== undefined) data.fullName = parsed.data.fullName;
  if (parsed.data.email !== undefined) data.email = parsed.data.email;
  if (parsed.data.role !== undefined) data.role = parsed.data.role;
  if (parsed.data.isActive !== undefined) data.isActive = parsed.data.isActive;
  if (parsed.data.password) data.passwordHash = await bcrypt.hash(parsed.data.password, 12);

  const user = await prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      _count: { select: { assignments: true } },
    },
  });
  res.json(jsonSafe(user));
});
