import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../prisma.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import type { AuthRequest } from "../../types.js";
import { jsonSafe } from "../../utils/serialize.js";

export const coursesRouter = Router();
coursesRouter.use(requireAuth, requireRole("MANAGER"));

const courseSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(4000).optional().default(""),
  coverImageUrl: z.string().url().optional().or(z.literal("")),
  passingScore: z.coerce.number().int().min(0).max(100).default(80),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
});
const blockSchema = z.object({ title: z.string().min(1).max(200), content: z.string().min(1), imageUrl: z.string().url().optional().or(z.literal("")), position: z.coerce.number().int().min(1) });
const questionSchema = z.object({
  text: z.string().min(2),
  position: z.coerce.number().int().min(1),
  options: z.array(z.object({ text: z.string().trim().min(1), isCorrect: z.boolean() })).min(2).max(8)
    .refine((opts) => opts.filter(o => o.isCorrect).length === 1, "Ровно один вариант должен быть правильным"),
});

coursesRouter.get("/", async (req: AuthRequest, res) => {
  const orgId = BigInt(req.user!.organizationId);
  const courses = await prisma.course.findMany({
    where: { organizationId: orgId },
    include: { _count: { select: { blocks: true, assignments: true } }, test: { include: { _count: { select: { questions: true } } } } },
    orderBy: { updatedAt: "desc" },
  });
  res.json(jsonSafe(courses));
});

coursesRouter.post("/", async (req: AuthRequest, res) => {
  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Некорректные данные курса", details: parsed.error.flatten() });
  const course = await prisma.course.create({ data: {
    organizationId: BigInt(req.user!.organizationId), createdById: BigInt(req.user!.id), ...parsed.data,
    coverImageUrl: parsed.data.coverImageUrl || null,
  }});
  res.status(201).json(jsonSafe(course));
});

coursesRouter.get("/:id", async (req: AuthRequest, res) => {
  const course = await prisma.course.findFirst({
    where: { id: BigInt(req.params.id), organizationId: BigInt(req.user!.organizationId) },
    include: { blocks: { orderBy: { position: "asc" } }, test: { include: { questions: { orderBy: { position: "asc" }, include: { options: true } } } } },
  });
  if (!course) return res.status(404).json({ message: "Курс не найден" });
  res.json(jsonSafe(course));
});

coursesRouter.put("/:id", async (req: AuthRequest, res) => {
  const parsed = courseSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Некорректные данные курса", details: parsed.error.flatten() });
  const existing = await prisma.course.findFirst({ where: { id: BigInt(req.params.id), organizationId: BigInt(req.user!.organizationId) } });
  if (!existing) return res.status(404).json({ message: "Курс не найден" });
  const data = { ...parsed.data, coverImageUrl: parsed.data.coverImageUrl === "" ? null : parsed.data.coverImageUrl };
  const course = await prisma.course.update({ where: { id: existing.id }, data });
  res.json(jsonSafe(course));
});



coursesRouter.post("/:id/archive", async (req: AuthRequest, res) => {
  const existing = await prisma.course.findFirst({
    where: { id: BigInt(req.params.id), organizationId: BigInt(req.user!.organizationId) },
  });
  if (!existing) return res.status(404).json({ message: "Курс не найден" });
  if (existing.status === "ARCHIVED") return res.json(jsonSafe(existing));
  const course = await prisma.course.update({ where: { id: existing.id }, data: { status: "ARCHIVED" } });
  res.json(jsonSafe(course));
});

coursesRouter.post("/:id/restore", async (req: AuthRequest, res) => {
  const existing = await prisma.course.findFirst({
    where: { id: BigInt(req.params.id), organizationId: BigInt(req.user!.organizationId) },
  });
  if (!existing) return res.status(404).json({ message: "Курс не найден" });
  if (existing.status !== "ARCHIVED") return res.json(jsonSafe(existing));
  const course = await prisma.course.update({ where: { id: existing.id }, data: { status: "DRAFT" } });
  res.json(jsonSafe(course));
});

coursesRouter.delete("/:id", async (req: AuthRequest, res) => {
  const existing = await prisma.course.findFirst({ where: { id: BigInt(req.params.id), organizationId: BigInt(req.user!.organizationId) }, include: { _count: { select: { assignments: true } } } });
  if (!existing) return res.status(404).json({ message: "Курс не найден" });
  if (existing._count.assignments > 0) return res.status(409).json({ message: "Курс уже назначался. Архивируйте его вместо удаления." });
  await prisma.course.delete({ where: { id: existing.id } });
  res.status(204).end();
});

coursesRouter.post("/:courseId/blocks", async (req: AuthRequest, res) => {
  const parsed = blockSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Некорректная карточка", details: parsed.error.flatten() });
  const course = await prisma.course.findFirst({ where: { id: BigInt(req.params.courseId), organizationId: BigInt(req.user!.organizationId) } });
  if (!course) return res.status(404).json({ message: "Курс не найден" });
  const block = await prisma.courseBlock.create({ data: { courseId: course.id, ...parsed.data, imageUrl: parsed.data.imageUrl || null } });
  res.status(201).json(jsonSafe(block));
});

coursesRouter.put("/blocks/:blockId", async (req: AuthRequest, res) => {
  const parsed = blockSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Некорректная карточка", details: parsed.error.flatten() });
  const block = await prisma.courseBlock.findFirst({ where: { id: BigInt(req.params.blockId), course: { organizationId: BigInt(req.user!.organizationId) } } });
  if (!block) return res.status(404).json({ message: "Карточка не найдена" });
  const updated = await prisma.courseBlock.update({ where: { id: block.id }, data: { ...parsed.data, imageUrl: parsed.data.imageUrl === "" ? null : parsed.data.imageUrl } });
  res.json(jsonSafe(updated));
});

coursesRouter.delete("/blocks/:blockId", async (req: AuthRequest, res) => {
  const block = await prisma.courseBlock.findFirst({ where: { id: BigInt(req.params.blockId), course: { organizationId: BigInt(req.user!.organizationId) } } });
  if (!block) return res.status(404).json({ message: "Карточка не найдена" });
  await prisma.courseBlock.delete({ where: { id: block.id } });
  res.status(204).end();
});

coursesRouter.post("/:courseId/test", async (req: AuthRequest, res) => {
  const course = await prisma.course.findFirst({ where: { id: BigInt(req.params.courseId), organizationId: BigInt(req.user!.organizationId) } });
  if (!course) return res.status(404).json({ message: "Курс не найден" });
  const test = await prisma.test.upsert({ where: { courseId: course.id }, create: { courseId: course.id }, update: {} });
  res.status(201).json(jsonSafe(test));
});

coursesRouter.post("/tests/:testId/questions", async (req: AuthRequest, res) => {
  const parsed = questionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Некорректный вопрос", details: parsed.error.flatten() });
  const test = await prisma.test.findFirst({ where: { id: BigInt(req.params.testId), course: { organizationId: BigInt(req.user!.organizationId) } } });
  if (!test) return res.status(404).json({ message: "Тест не найден" });
  const question = await prisma.question.create({ data: {
    testId: test.id, text: parsed.data.text, position: parsed.data.position,
    options: { create: parsed.data.options },
  }, include: { options: true } });
  res.status(201).json(jsonSafe(question));
});


coursesRouter.put("/questions/:questionId", async (req: AuthRequest, res) => {
  const parsed = questionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Некорректный вопрос", details: parsed.error.flatten() });

  const question = await prisma.question.findFirst({
    where: { id: BigInt(req.params.questionId), test: { course: { organizationId: BigInt(req.user!.organizationId) } } },
    include: { _count: { select: { answers: true } } },
  });
  if (!question) return res.status(404).json({ message: "Вопрос не найден" });
  if (question._count.answers > 0) {
    return res.status(409).json({ message: "Нельзя менять варианты вопроса, по которому уже есть результаты тестирования" });
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.answerOption.deleteMany({ where: { questionId: question.id } });
    return tx.question.update({
      where: { id: question.id },
      data: {
        text: parsed.data.text,
        position: parsed.data.position,
        options: { create: parsed.data.options },
      },
      include: { options: true },
    });
  });
  res.json(jsonSafe(updated));
});

coursesRouter.delete("/questions/:questionId", async (req: AuthRequest, res) => {
  const q = await prisma.question.findFirst({
    where: { id: BigInt(req.params.questionId), test: { course: { organizationId: BigInt(req.user!.organizationId) } } },
    include: { _count: { select: { answers: true } } },
  });
  if (!q) return res.status(404).json({ message: "Вопрос не найден" });
  if (q._count.answers > 0) return res.status(409).json({ message: "Нельзя удалить вопрос, по которому уже есть результаты тестирования" });
  await prisma.question.delete({ where: { id: q.id } });
  res.status(204).end();
});
