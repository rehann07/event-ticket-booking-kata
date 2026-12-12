import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { db } from "../prisma/db.js";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-in-production";

const registerSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(1),
  password: z.string().min(6),
  role: z.enum(["USER", "ADMIN"]).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export interface JwtUserPayload {
  sub: number;
  email: string;
  role: string;
}

function sanitizeUser(user: {
  id: number;
  email: string;
  name: string | null;
  role: string;
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

export class AuthService {
  async register(input: unknown) {
    const parsed = registerSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error("Invalid registration data");
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    const existing = await db.orm.User.where({ email: normalizedEmail }).first();
    if (existing) {
      throw new Error("User with this email already exists");
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const created = await db.orm.User.create({
      email: normalizedEmail,
      name: parsed.data.name,
      passwordHash,
      role: parsed.data.role ?? "USER",
    });

    return sanitizeUser(created);
  }

  async login(input: unknown) {
    const parsed = loginSchema.safeParse(input);
    if (!parsed.success) {
      throw new Error("Invalid credentials");
    }

    const normalizedEmail = parsed.data.email.toLowerCase();
    const user = await db.orm.User.where({ email: normalizedEmail }).first();
    if (!user || !user.passwordHash) {
      throw new Error("Invalid credentials");
    }

    const validPassword = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!validPassword) {
      throw new Error("Invalid credentials");
    }

    const payload: JwtUserPayload = {
      sub: user.id,
      email: user.email,
      role: user.role ?? "USER",
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "24h" });

    return {
      token,
      user: sanitizeUser({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role ?? "USER",
      }),
    };
  }

  verifyToken(token: string): JwtUserPayload {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (typeof decoded !== "object" || decoded === null) {
      throw new Error("Invalid or expired token");
    }
    const sub = Number((decoded as { sub?: unknown }).sub);
    const email = (decoded as { email?: unknown }).email;
    const role = (decoded as { role?: unknown }).role;
    if (!Number.isInteger(sub) || sub <= 0 || typeof email !== "string") {
      throw new Error("Invalid or expired token");
    }
    return {
      sub,
      email,
      role: typeof role === "string" ? role : "USER",
    };
  }
}

