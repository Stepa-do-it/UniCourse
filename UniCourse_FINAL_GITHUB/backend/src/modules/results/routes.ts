import { Router } from "express";
import { prisma } from "../../prisma.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import type { AuthRequest } from "../../types.js";
import { jsonSafe } from "../../utils/serialize.js";

export const resultsRouter = Router();
resultsRouter.use(requireAuth, requireRole("MANAGER"));

resultsRouter.get("/dashboard", async (req: AuthRequest, res) => {
  const orgId = BigInt(req.user!.organizationId);
  const [employees, courses, activeAssignments, completedAssignments, recent] = await Promise.all([
    prisma.user.count({ where: { organizationId: orgId, role: "EMPLOYEE", isActive: true } }),
    prisma.course.count({ where: { organizationId: orgId, status: { not: "ARCHIVED" } } }),
    prisma.courseAssignment.count({ where: { course: { organizationId: orgId }, status: { in: ["ASSIGNED", "IN_PROGRESS"] } } }),
    prisma.courseAssignment.count({ where: { course: { organizationId: orgId }, status: "COMPLETED" } }),
    prisma.testAttempt.findMany({ where: { assignment: { course: { organizationId: orgId } }, status: { in: ["PASSED", "FAILED"] } }, include: { assignment: { include: { user: true, course: true } } }, orderBy: { completedAt: "desc" }, take: 8 }),
  ]);
  res.json(jsonSafe({ employees, courses, activeAssignments, completedAssignments, recent }));
});

resultsRouter.get("/", async (req: AuthRequest, res) => {
  const orgId = BigInt(req.user!.organizationId);
  const assignments = await prisma.courseAssignment.findMany({
    where: { course: { organizationId: orgId } },
    include: {
      user: { select: { id: true, fullName: true, email: true } },
      course: { select: { id: true, title: true, passingScore: true, _count: { select: { blocks: true } } } },
      progress: true,
      attempts: { where: { status: { in: ["PASSED", "FAILED"] } }, orderBy: { completedAt: "desc" }, take: 1 },
    }, orderBy: { assignedAt: "desc" },
  });
  const data = assignments.map(a => ({ ...a, progressPercent: a.course._count.blocks ? Math.round((a.progress.length / a.course._count.blocks) * 100) : 0, lastScore: a.attempts[0]?.score ?? null, lastAttemptStatus: a.attempts[0]?.status ?? null }));
  res.json(jsonSafe(data));
});
