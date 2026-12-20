import type { Request } from "express";

export type AuthUser = {
  id: string;
  organizationId: string;
  role: "MANAGER" | "EMPLOYEE";
  fullName: string;
  email: string;
};

export type AuthRequest = Request & { user?: AuthUser };
