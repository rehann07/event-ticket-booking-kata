import { describe, it, expect } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { app } from "../src/app.js";

describe("Auth REST API", () => {
  it("registers a new user via POST /api/auth/register and rejects duplicate email with 409", async () => {
    const email = `auth-${randomUUID()}@example.com`;
    const payload = {
      email,
      name: "Auth User",
      password: "Password123!",
    };

    const first = await request(app)
      .post("/api/auth/register")
      .send(payload);

    expect(first.status).toBe(201);
    expect(first.body.email).toBe(email);
    expect(first.body.name).toBe("Auth User");
    expect(first.body.password).toBeUndefined();
    expect(first.body.passwordHash).toBeUndefined();

    const duplicate = await request(app)
      .post("/api/auth/register")
      .send(payload);

    expect(duplicate.status).toBe(409);
  });

  it("logs in via POST /api/auth/login with a token and rejects bad credentials with 401", async () => {
    const email = `login-${randomUUID()}@example.com`;
    const password = "SecretPassword123!";

    const reg = await request(app)
      .post("/api/auth/register")
      .send({
        email,
        name: "Login User",
        password,
      });

    expect(reg.status).toBe(201);

    const badLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email,
        password: "WrongPassword!",
      });

    expect(badLogin.status).toBe(401);

    const goodLogin = await request(app)
      .post("/api/auth/login")
      .send({
        email,
        password,
      });

    expect(goodLogin.status).toBe(200);
    expect(typeof goodLogin.body.token).toBe("string");
    expect(goodLogin.body.token.length).toBeGreaterThan(10);
    expect(goodLogin.body.user?.email).toBe(email);
  });
});
