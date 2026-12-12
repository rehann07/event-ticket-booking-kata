import { describe, it, expect } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { db } from "../src/prisma/db.js";
import { app } from "../src/app.js";

function futureIso(hoursFromNow = 24) {
  return new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();
}

async function getAdminToken() {
  const email = `admin-api-${randomUUID()}@example.com`;
  const password = "Password123!";
  await request(app).post("/api/auth/register").send({
    email,
    name: "API Admin",
    password,
    role: "ADMIN",
  });
  const login = await request(app).post("/api/auth/login").send({ email, password });
  return login.body.token as string;
}

describe("Event & Booking REST API", () => {
  it("exposes GET /api/health and sets CORS headers", async () => {
    const res = await request(app)
      .get("/api/health")
      .set("Origin", "http://localhost:5173");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
    expect(res.headers["access-control-allow-origin"]).toBeDefined();
  });

  it("creates an event via POST /api/events and rejects duplicate eventCode with 409", async () => {
    const adminToken = await getAdminToken();
    const eventCode = `API-EVT-${randomUUID()}`;
    const payload = {
      eventCode,
      name: "API Summit",
      venue: "Solapur Arena",
      category: "conference",
      startsAt: futureIso(48),
      ticketPrice: 600,
      seatsAvailable: 40,
    };

    const created = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(payload);

    expect(created.status).toBe(201);
    expect(created.body.eventCode).toBe(eventCode);

    const duplicate = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(payload);

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error).toMatch(/event code already exists/i);
  });

  it("books tickets via POST /api/bookings and cancels via POST /api/bookings/:id/cancel", async () => {
    const adminToken = await getAdminToken();
    const user = await db.orm.User.create({
      email: `api-user-${randomUUID()}@example.com`,
      name: "API Attendee",
    });

    const eventRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: `API-BKG-${randomUUID()}`,
        name: "Music Fest",
        venue: "Open Grounds",
        category: "concert",
        startsAt: futureIso(72),
        ticketPrice: 500,
        seatsAvailable: 30,
      });

    expect(eventRes.status).toBe(201);

    const bookRes = await request(app)
      .post("/api/bookings")
      .send({
        userId: user.id,
        eventId: eventRes.body.id,
        tickets: 3,
      });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.totalPrice).toBe(1500);
    expect(bookRes.body.status).toBe("confirmed");

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .send({ userId: user.id });

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe("cancelled");
  });

  it("lists events via GET /api/events and filters bookings via GET /api/bookings?userId=...", async () => {
    const adminToken = await getAdminToken();
    const userA = await db.orm.User.create({
      email: `user-a-${randomUUID()}@example.com`,
      name: "User A",
    });
    const userB = await db.orm.User.create({
      email: `user-b-${randomUUID()}@example.com`,
      name: "User B",
    });

    const code = `API-LIST-${randomUUID()}`;
    const eventRes = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: code,
        name: "Design Talk",
        venue: "Auditorium",
        category: "conference",
        startsAt: futureIso(96),
        ticketPrice: 250,
        seatsAvailable: 50,
      });

    expect(eventRes.status).toBe(201);

    const listEventsRes = await request(app).get("/api/events");
    expect(listEventsRes.status).toBe(200);
    expect(Array.isArray(listEventsRes.body)).toBe(true);
    expect(listEventsRes.body.some((e: { eventCode: string }) => e.eventCode === code)).toBe(true);

    await request(app).post("/api/bookings").send({
      userId: userA.id,
      eventId: eventRes.body.id,
      tickets: 2,
    });
    await request(app).post("/api/bookings").send({
      userId: userB.id,
      eventId: eventRes.body.id,
      tickets: 1,
    });

    const userABookingsRes = await request(app).get(`/api/bookings?userId=${userA.id}`);
    expect(userABookingsRes.status).toBe(200);
    expect(Array.isArray(userABookingsRes.body)).toBe(true);
    expect(userABookingsRes.body.length).toBe(1);
    expect(userABookingsRes.body[0].userId).toBe(userA.id);
  });
});
