import { Router } from "express";
import { prisma } from "../../prisma.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import type { AuthRequest } from "../../types.js";
import { jsonSafe } from "../../utils/serialize.js";

export const learningRouter = Router();
learningRouter.use(requireAuth, requireRole("EMPLOYEE"));

learningRouter.post("/assignments/:assignmentId/blocks/:blockId/complete", async (req: AuthRequest, res) => {
  const assignmentId = BigInt(req.params.assignmentId);
  const blockId = BigInt(req.params.blockId);
  const assignment = await prisma.courseAssignment.findFirst({ where: { id: assignmentId, userId: BigInt(req.user!.id) }, include: { course: true } });
  if (!assignment) return res.status(404).json({ message: "Назначение не найдено" });
  if (assignment.course.status === "ARCHIVED") return res.status(410).json({ message: "Курс перемещён в архив и больше недоступен для прохождения." });
  if (assignment.status !== "COMPLETED" && assignment.dueAt && assignment.dueAt.getTime() < Date.now()) return res.status(410).json({ message: "Срок прохождения истёк. Обратитесь к менеджеру для продления срока." });
  const block = await prisma.courseBlock.findFirst({ where: { id: blockId, courseId: assignment.courseId } });
  if (!block) return res.status(400).json({ message: "Карточка не относится к этому курсу" });
  await prisma.$transaction([
    prisma.blockProgress.upsert({ where: { assignmentId_blockId: { assignmentId, blockId } }, create: { assignmentId, blockId }, update: {} }),
    prisma.courseAssignment.updateMany({ where: { id: assignmentId, status: "ASSIGNED" }, data: { status: "IN_PROGRESS" } }),
  ]);
  const progress = await prisma.blockProgress.count({ where: { assignmentId } });
  res.json(jsonSafe({ completed: true, progress }));
});
