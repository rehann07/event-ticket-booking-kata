import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { EventService } from "../src/services/eventService.js";

describe("EventService - Unique event code", () => {
  it("rejects creating an event when eventCode already exists", async () => {
    const service = new EventService();
    const eventCode = `EVT-${randomUUID()}`;

    const baseEvent = {
      eventCode,
      name: "Tech Summit",
      venue: "Pune Convention Center",
      category: "conference",
      startsAt: new Date("2027-02-10T10:00:00.000Z"),
      ticketPrice: 500,
      seatsAvailable: 100,
    };

    await service.createEvent(baseEvent);

    await expect(
      service.createEvent({
        ...baseEvent,
        name: "Duplicate Summit",
      })
    ).rejects.toThrow(/event code already exists/i);
  });
});
