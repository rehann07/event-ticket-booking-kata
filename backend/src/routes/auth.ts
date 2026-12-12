import { Router, type Request, type Response } from "express";
import { AuthService } from "../services/authService.js";
import { sendServiceError } from "./httpError.js";

const router = Router();
const authService = new AuthService();

router.post("/register", async (req: Request, res: Response) => {
  try {
    const user = await authService.register(req.body);
    return res.status(201).json(user);
  } catch (err) {
    return sendServiceError(res, err, "Failed to register user");
  }
});

router.post("/login", async (req: Request, res: Response) => {
  try {
    const result = await authService.login(req.body);
    return res.status(200).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid credentials";
    if (/invalid credentials/i.test(message)) {
      return res.status(401).json({ error: message });
    }
    return sendServiceError(res, err, "Failed to log in");
  }
});

export default router;
