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

  const reg = await request(app).post("/api/auth/register").send({
    email,
    name: `${role} Member`,
    password,
    role,
  });
  expect(reg.status).toBe(201);

  const login = await request(app).post("/api/auth/login").send({
    email,
    password,
  });
  expect(login.status).toBe(200);
  return login.body.token as string;
}

describe("Protected Admin Events & Search API", () => {
  it("rejects unauthenticated and non-admin users on POST, PUT, and DELETE /api/events", async () => {
    const userToken = await registerAndLogin("USER");
    const adminToken = await registerAndLogin("ADMIN");

    const samplePayload = {
      eventCode: `EVT-RBAC-${randomUUID()}`,
      name: "Admin Only Summit",
      venue: "Main Hall",
      category: "conference",
      startsAt: futureIso(48),
      ticketPrice: 500,
      seatsAvailable: 50,
    };

    const unauthPost = await request(app).post("/api/events").send(samplePayload);
    expect(unauthPost.status).toBe(401);

    const userPost = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send(samplePayload);
    expect(userPost.status).toBe(403);

    const created = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(samplePayload);
    expect(created.status).toBe(201);
    const eventId = created.body.id as number;

    const userPut = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ name: "Hacked Name" });
    expect(userPut.status).toBe(403);

    const userDelete = await request(app)
      .delete(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(userDelete.status).toBe(403);
  });

  it("allows ADMIN to update and delete an event", async () => {
    const adminToken = await registerAndLogin("ADMIN");
    const code = `EVT-UPD-${randomUUID()}`;

    const created = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: code,
        name: "Initial Conference",
        venue: "Solapur Hall",
        category: "conference",
        startsAt: futureIso(72),
        ticketPrice: 400,
        seatsAvailable: 80,
      });
    expect(created.status).toBe(201);

    const updated = await request(app)
      .put(`/api/events/${created.body.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Conference",
        ticketPrice: 650,
      });
    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe("Updated Conference");
    expect(updated.body.ticketPrice).toBe(650);

    const deleted = await request(app)
      .delete(`/api/events/${created.body.id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect([200, 204]).toContain(deleted.status);
  });

  it("searches events via GET /api/events/search by category, venue, and price range", async () => {
    const adminToken = await registerAndLogin("ADMIN");
    const uniqueTag = randomUUID().slice(0, 8);

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: `EVT-SRCH-1-${uniqueTag}`,
        name: `Jazz Night ${uniqueTag}`,
        venue: "Mumbai Dome",
        category: "concert",
        startsAt: futureIso(48),
        ticketPrice: 1200,
        seatsAvailable: 100,
      });

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: `EVT-SRCH-2-${uniqueTag}`,
        name: `Coding Workshop ${uniqueTag}`,
        venue: "Pune Hub",
        category: "conference",
        startsAt: futureIso(96),
        ticketPrice: 300,
        seatsAvailable: 40,
      });

    const res = await request(app).get(
      `/api/events/search?q=${uniqueTag}&category=concert&venue=Mumbai&minPrice=1000&maxPrice=1500`
    );

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(1);
    expect(res.body[0].category).toBe("concert");
    expect(res.body[0].venue).toBe("Mumbai Dome");
  });

  it("returns 404 when ADMIN updates a non-existent event via PUT /api/events/:id", async () => {
    const adminToken = await registerAndLogin("ADMIN");

    const res = await request(app)
      .put("/api/events/999999")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Missing Event" });

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });

  it("rejects invalid event payloads on POST /api/events with 400", async () => {
    const adminToken = await registerAndLogin("ADMIN");

    const negativePrice = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: `EVT-INV-${randomUUID()}`,
        name: "Invalid Price Event",
        venue: "Main Hall",
        category: "conference",
        startsAt: futureIso(24),
        ticketPrice: -50,
        seatsAvailable: 10,
      });

    expect(negativePrice.status).toBe(400);

    const invalidDate = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: `EVT-DATE-${randomUUID()}`,
        name: "Invalid Date Event",
        venue: "Main Hall",
        category: "conference",
        startsAt: "not-a-date",
        ticketPrice: 100,
        seatsAvailable: 10,
      });

    expect(invalidDate.status).toBe(400);
  });

  it("returns only upcoming events from GET /api/events", async () => {
    const adminToken = await registerAndLogin("ADMIN");
    const pastCode = `EVT-PAST-${randomUUID()}`;
    const futureCode = `EVT-FUT-${randomUUID()}`;

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: pastCode,
        name: "Past Event",
        venue: "Old Hall",
        category: "conference",
        startsAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        ticketPrice: 100,
        seatsAvailable: 20,
      });

    await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        eventCode: futureCode,
        name: "Upcoming Event",
        venue: "New Hall",
        category: "conference",
        startsAt: futureIso(36),
        ticketPrice: 200,
        seatsAvailable: 20,
      });

    const listRes = await request(app).get("/api/events");
    expect(listRes.status).toBe(200);
    expect(listRes.body.some((e: { eventCode: string }) => e.eventCode === futureCode)).toBe(true);
    expect(listRes.body.some((e: { eventCode: string }) => e.eventCode === pastCode)).toBe(false);
  });
});
