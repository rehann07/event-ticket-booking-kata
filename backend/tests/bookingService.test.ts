import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { EventService } from "../src/services/eventService.js";
import { BookingService } from "../src/services/bookingService.js";

describe("BookingService - Booking rules", () => {
  it("rejects booking tickets for an event that has already started or passed", async () => {
    const eventService = new EventService();
    const bookingService = new BookingService();

    const pastEvent = await eventService.createEvent({
      eventCode: `EVT-PAST-${randomUUID()}`,
      name: "Past Concert",
      venue: "City Arena",
      category: "concert",
      startsAt: new Date(Date.now() - 60 * 60 * 1000),
      ticketPrice: 800,
      seatsAvailable: 50,
    });

    await expect(
      bookingService.bookTickets({
        userId: 1,
        eventId: pastEvent.id,
        tickets: 2,
      })
    ).rejects.toThrow(/past event|already started/i);
  });
});
