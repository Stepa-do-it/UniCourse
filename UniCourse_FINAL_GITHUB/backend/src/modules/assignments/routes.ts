import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../prisma.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import type { AuthRequest } from "../../types.js";
import { jsonSafe } from "../../utils/serialize.js";

export const assignmentsRouter = Router();
const assignSchema = z.object({ courseId: z.string().regex(/^\d+$/), userId: z.string().regex(/^\d+$/), dueAt: z.string().datetime().optional().nullable() });
const deadlineSchema = z.object({ dueAt: z.string().datetime().nullable() });

assignmentsRouter.post("/", requireAuth, requireRole("MANAGER"), async (req: AuthRequest, res) => {
  const parsed = assignSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Некорректные данные назначения" });
  const orgId = BigInt(req.user!.organizationId);
  const [course, user] = await Promise.all([
    prisma.course.findFirst({ where: { id: BigInt(parsed.data.courseId), organizationId: orgId } }),
    prisma.user.findFirst({ where: { id: BigInt(parsed.data.userId), organizationId: orgId, role: "EMPLOYEE", isActive: true } }),
  ]);
  if (!course || !user) return res.status(404).json({ message: "Курс или сотрудник не найден" });
  if (course.status !== "PUBLISHED") return res.status(409).json({ message: "Сначала опубликуйте курс" });
  const existing = await prisma.courseAssignment.findUnique({ where: { courseId_userId: { courseId: course.id, userId: user.id } } });
  if (existing) return res.status(409).json({ message: "Этот курс уже назначен сотруднику" });
  const assignment = await prisma.courseAssignment.create({ data: {
    courseId: course.id, userId: user.id, dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null,
  }});
  res.status(201).json(jsonSafe(assignment));
});

assignmentsRouter.patch("/:id/deadline", requireAuth, requireRole("MANAGER"), async (req: AuthRequest, res) => {
  const parsed = deadlineSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Некорректный срок" });
  const assignment = await prisma.courseAssignment.findFirst({
    where: { id: BigInt(req.params.id), course: { organizationId: BigInt(req.user!.organizationId) } },
  });
  if (!assignment) return res.status(404).json({ message: "Назначение не найдено" });
  const updated = await prisma.courseAssignment.update({
    where: { id: assignment.id },
    data: { dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null },
  });
  res.json(jsonSafe(updated));
});

assignmentsRouter.get("/my", requireAuth, requireRole("EMPLOYEE"), async (req: AuthRequest, res) => {
  const rows = await prisma.courseAssignment.findMany({
    where: { userId: BigInt(req.user!.id), course: { status: { not: "ARCHIVED" } } },
    include: {
      course: { include: { _count: { select: { blocks: true } }, test: { include: { _count: { select: { questions: true } } } } } },
      progress: true,
      attempts: { where: { status: { in: ["PASSED", "FAILED"] } }, orderBy: { completedAt: "desc" }, take: 1 },
    },
    orderBy: { assignedAt: "desc" },
  });
  const now = Date.now();
  const data = rows.map(a => ({
    ...a,
    progressPercent: a.course._count.blocks === 0 ? 0 : Math.round((a.progress.length / a.course._count.blocks) * 100),
    lastScore: a.attempts[0]?.score ?? null,
    deadlineExpired: a.status !== "COMPLETED" && !!a.dueAt && a.dueAt.getTime() < now,
  }));
  res.json(jsonSafe(data));
});

assignmentsRouter.get("/:id", requireAuth, async (req: AuthRequest, res) => {
  const id = BigInt(req.params.id);
  const where = req.user!.role === "EMPLOYEE"
    ? { id, userId: BigInt(req.user!.id) }
    : { id, course: { organizationId: BigInt(req.user!.organizationId) } };
  const assignment = await prisma.courseAssignment.findFirst({
    where,
    include: {
      course: {
        include: {
          blocks: { orderBy: { position: "asc" } },
          test: {
            include: {
              questions: {
                orderBy: { position: "asc" },
                include: { options: { select: { id: true, text: true } } },
              },
            },
          },
        },
      },
      progress: true,
      user: { select: { id: true, fullName: true, email: true } },
    },
  });
  if (!assignment) return res.status(404).json({ message: "Назначение не найдено" });
  if (req.user!.role === "EMPLOYEE" && assignment.course.status === "ARCHIVED") {
    return res.status(410).json({ message: "Курс перемещён в архив и больше недоступен для прохождения." });
  }
  const deadlineExpired = assignment.status !== "COMPLETED" && !!assignment.dueAt && assignment.dueAt.getTime() < Date.now();
  res.json(jsonSafe({ ...assignment, deadlineExpired }));
});
