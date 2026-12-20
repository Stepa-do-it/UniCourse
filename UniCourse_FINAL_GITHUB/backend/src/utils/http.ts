import type { Response } from "express";

export function badRequest(res: Response, message: string, details?: unknown) {
  return res.status(400).json({ message, details });
}
export function forbidden(res: Response, message = "Недостаточно прав") {
  return res.status(403).json({ message });
}
export function notFound(res: Response, message = "Объект не найден") {
  return res.status(404).json({ message });
}
