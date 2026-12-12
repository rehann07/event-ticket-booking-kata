import { describe, it, expect } from "vitest";
import { EventService } from "../src/services/eventService";

describe("EventService - Unique event code", () => {
  it("rejects creating an event when eventCode already exists", async () => {
    const service = new EventService();

    const baseEvent = {
      eventCode: "EVT-101",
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
