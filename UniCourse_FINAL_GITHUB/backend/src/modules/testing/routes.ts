import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../prisma.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import type { AuthRequest } from "../../types.js";
import { jsonSafe } from "../../utils/serialize.js";

export const testingRouter = Router();
testingRouter.use(requireAuth, requireRole("EMPLOYEE"));

const submitSchema = z.object({ answers: z.array(z.object({ questionId: z.string().regex(/^\d+$/), optionId: z.string().regex(/^\d+$/) })).min(1) });

testingRouter.post("/assignments/:assignmentId/attempts", async (req: AuthRequest, res) => {
  const assignment = await prisma.courseAssignment.findFirst({
    where: { id: BigInt(req.params.assignmentId), userId: BigInt(req.user!.id) },
    include: { course: { include: { test: true, _count: { select: { blocks: true } } } }, progress: true },
  });
  if (!assignment?.course.test) return res.status(404).json({ message: "Тест не найден" });
  if (assignment.course.status === "ARCHIVED") return res.status(410).json({ message: "Курс перемещён в архив и больше недоступен для прохождения." });
  if (assignment.status !== "COMPLETED" && assignment.dueAt && assignment.dueAt.getTime() < Date.now()) return res.status(410).json({ message: "Срок прохождения истёк. Обратитесь к менеджеру для продления срока." });
  if (assignment.progress.length < assignment.course._count.blocks) return res.status(409).json({ message: "Сначала пройдите все карточки курса" });
  const attempt = await prisma.testAttempt.create({ data: { assignmentId: assignment.id, testId: assignment.course.test.id } });
  res.status(201).json(jsonSafe(attempt));
});

testingRouter.post("/attempts/:attemptId/submit", async (req: AuthRequest, res) => {
  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Ответьте на все вопросы" });
  const attempt = await prisma.testAttempt.findFirst({
    where: { id: BigInt(req.params.attemptId), assignment: { userId: BigInt(req.user!.id) }, status: "IN_PROGRESS" },
    include: { assignment: { include: { course: true } }, test: { include: { questions: { include: { options: true } } } } },
  });
  if (!attempt) return res.status(404).json({ message: "Активная попытка не найдена" });
  if (attempt.assignment.course.status === "ARCHIVED") return res.status(410).json({ message: "Курс перемещён в архив и больше недоступен для прохождения." });
  if (attempt.assignment.status !== "COMPLETED" && attempt.assignment.dueAt && attempt.assignment.dueAt.getTime() < Date.now()) return res.status(410).json({ message: "Срок прохождения истёк. Обратитесь к менеджеру для продления срока." });
  if (parsed.data.answers.length !== attempt.test.questions.length) return res.status(400).json({ message: "Нужно ответить на каждый вопрос" });

  const answerByQuestion = new Map(parsed.data.answers.map(a => [a.questionId, a.optionId]));
  const rows: { questionId: bigint; selectedOptionId: bigint; isCorrect: boolean }[] = [];
  let correct = 0;
  for (const q of attempt.test.questions) {
    const selected = answerByQuestion.get(q.id.toString());
    if (!selected) return res.status(400).json({ message: "Нужно ответить на каждый вопрос" });
    const option = q.options.find(o => o.id.toString() === selected);
    if (!option) return res.status(400).json({ message: "Выбран недопустимый вариант ответа" });
    if (option.isCorrect) correct++;
    rows.push({ questionId: q.id, selectedOptionId: option.id, isCorrect: option.isCorrect });
  }
  const score = Math.round((correct / attempt.test.questions.length) * 100);
  const status = score >= attempt.assignment.course.passingScore ? "PASSED" as const : "FAILED" as const;
  const completedAt = new Date();

  await prisma.$transaction(async tx => {
    await tx.attemptAnswer.createMany({ data: rows.map(r => ({ attemptId: attempt.id, ...r })) });
    await tx.testAttempt.update({ where: { id: attempt.id }, data: { score, status, completedAt } });
    if (status === "PASSED") await tx.courseAssignment.update({ where: { id: attempt.assignmentId }, data: { status: "COMPLETED", completedAt } });
  });
  res.json({ score, status, correct, total: attempt.test.questions.length, passingScore: attempt.assignment.course.passingScore });
});
