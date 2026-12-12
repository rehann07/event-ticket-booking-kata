import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { EventService } from "../src/services/eventService.js";

function buildEventInput(eventCode: string, name = "Tech Summit") {
  return {
    eventCode,
    name,
    venue: "Pune Convention Center",
    category: "conference",
    startsAt: new Date("2027-02-10T10:00:00.000Z"),
    ticketPrice: 500,
    seatsAvailable: 100,
  };
}

describe("EventService - Unique event code", () => {
  it("rejects creating an event when eventCode already exists", async () => {
    const service = new EventService();
    const eventCode = `EVT-${randomUUID()}`;
    const baseEvent = buildEventInput(eventCode);

    await service.createEvent(baseEvent);

    await expect(
      service.createEvent({
        ...baseEvent,
        name: "Duplicate Summit",
      })
    ).rejects.toThrow(/event code already exists/i);
  });

  it("rejects updating an event when target eventCode already belongs to another event", async () => {
    const service = new EventService();
    const first = await service.createEvent(buildEventInput(`EVT-${randomUUID()}`, "Event One"));
    const second = await service.createEvent(buildEventInput(`EVT-${randomUUID()}`, "Event Two"));

    await expect(
      service.updateEvent(second.id, { eventCode: first.eventCode })
    ).rejects.toThrow(/event code already exists/i);
  });
});
