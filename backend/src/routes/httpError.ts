import type { Response } from "express";

export function sendServiceError(res: Response, err: unknown, fallbackMessage: string) {
  const message = err instanceof Error ? err.message : fallbackMessage;

  if (/already exists/i.test(message)) {
    return res.status(409).json({ error: message });
  }
  if (/not found/i.test(message)) {
    return res.status(404).json({ error: message });
  }
  if (/only the user who made/i.test(message)) {
    return res.status(403).json({ error: message });
  }

  return res.status(400).json({ error: message });
}
