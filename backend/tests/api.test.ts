import { describe, it, expect } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { app } from "../src/app.js";

function futureIso(hoursFromNow = 24) {
  return new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();
}

describe("Event & Booking REST API", () => {
  it("creates an event via POST /api/events and rejects duplicate eventCode with 409", async () => {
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
      .send(payload);

    expect(created.status).toBe(201);
    expect(created.body.eventCode).toBe(eventCode);

    const duplicate = await request(app)
      .post("/api/events")
      .send(payload);

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error).toMatch(/event code already exists/i);
  });
});
