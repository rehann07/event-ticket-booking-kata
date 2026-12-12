import { describe, it, expect } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { app } from "../src/app.js";

function futureIso(hoursFromNow = 24) {
  return new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();
}

async function registerAndLogin(role: "USER" | "ADMIN") {
  const email = `${role.toLowerCase()}-${randomUUID()}@example.com`;
  const password = "Password123!";

  await request(app).post("/api/auth/register").send({
    email,
    name: `${role} User`,
    password,
    role,
  });

  const login = await request(app).post("/api/auth/login").send({
    email,
    password,
  });

  return {
    token: login.body.token as string,
    userId: login.body.user.id as number,
  };
}

describe("Spec Booking & Add-Seats Endpoints", () => {
  it("books via POST /api/events/:id/book, lists own bookings via GET /api/bookings/me, and cancels with JWT", async () => {
    const admin = await registerAndLogin("ADMIN");
    const attendee = await registerAndLogin("USER");

    const unauthBook = await request(app)
      .post("/api/events/1/book")
      .send({ tickets: 1 });
    expect(unauthBook.status).toBe(401);

    const createdEvent = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        eventCode: `EVT-SPEC-${randomUUID()}`,
        name: "Spec Concert",
        venue: "Main Stage",
        category: "concert",
        startsAt: futureIso(48),
        ticketPrice: 450,
        seatsAvailable: 20,
      });
    expect(createdEvent.status).toBe(201);
    const eventId = createdEvent.body.id as number;

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${attendee.token}`)
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.userId).toBe(attendee.userId);
    expect(bookRes.body.totalPrice).toBe(900);

    const meRes = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${attendee.token}`);
    expect(meRes.status).toBe(200);
    expect(Array.isArray(meRes.body)).toBe(true);
    expect(meRes.body.some((b: { id: number }) => b.id === bookRes.body.id)).toBe(true);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.id}/cancel`)
      .set("Authorization", `Bearer ${attendee.token}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe("cancelled");
  });

  it("allows only ADMIN to add seats via POST /api/events/:id/add-seats", async () => {
    const admin = await registerAndLogin("ADMIN");
    const attendee = await registerAndLogin("USER");

    const createdEvent = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        eventCode: `EVT-SEAT-${randomUUID()}`,
        name: "Seat Expansion Event",
        venue: "Hall B",
        category: "conference",
        startsAt: futureIso(72),
        ticketPrice: 300,
        seatsAvailable: 10,
      });
    expect(createdEvent.status).toBe(201);
    const eventId = createdEvent.body.id as number;

    const forbiddenRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${attendee.token}`)
      .send({ seats: 50 });
    expect(forbiddenRes.status).toBe(403);

    const addedRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ seats: 50 });
    expect(addedRes.status).toBe(200);
    expect(addedRes.body.seatsAvailable).toBe(60);
  });
});
