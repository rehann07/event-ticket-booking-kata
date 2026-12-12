import { describe, it, expect } from "vitest";
import { randomUUID } from "node:crypto";
import { db } from "../src/prisma/db.js";
import { EventService } from "../src/services/eventService.js";
import { BookingService } from "../src/services/bookingService.js";

function futureDate(hoursFromNow = 24) {
  return new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
}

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

  it.each([0, -2, 1.5])(
    "rejects non-whole or less-than-1 ticket count (%s) without changing seatsAvailable",
    async (invalidTickets) => {
      const eventService = new EventService();
      const bookingService = new BookingService();

      const event = await eventService.createEvent({
        eventCode: `EVT-CNT-${randomUUID()}`,
        name: "Indie Showcase",
        venue: "Auditorium",
        category: "theatre",
        startsAt: futureDate(48),
        ticketPrice: 300,
        seatsAvailable: 25,
      });

      await expect(
        bookingService.bookTickets({
          userId: 1,
          eventId: event.id,
          tickets: invalidTickets,
        })
      ).rejects.toThrow(/whole number|at least 1|invalid ticket/i);

      const unchanged = await db.orm.Event
        .where({ id: event.id })
        .first();
      expect(unchanged?.seatsAvailable).toBe(25);
    }
  );

  it("rejects booking when tickets exceed seatsAvailable without changing seatsAvailable", async () => {
    const eventService = new EventService();
    const bookingService = new BookingService();

    const event = await eventService.createEvent({
      eventCode: `EVT-SEAT-${randomUUID()}`,
      name: "Championship Match",
      venue: "Stadium",
      category: "sports",
      startsAt: futureDate(72),
      ticketPrice: 1200,
      seatsAvailable: 5,
    });

    await expect(
      bookingService.bookTickets({
        userId: 1,
        eventId: event.id,
        tickets: 6,
      })
    ).rejects.toThrow(/insufficient seats|exceed.*seats available|not enough seats/i);

    const unchanged = await db.orm.Event
      .where({ id: event.id })
      .first();
    expect(unchanged?.seatsAvailable).toBe(5);
  });

  it("creates a confirmed booking with totalPrice and decrements seatsAvailable", async () => {
    const eventService = new EventService();
    const bookingService = new BookingService();

    const user = await db.orm.User.create({
      email: `user-${randomUUID()}@example.com`,
      name: "Test Attendee",
    });

    const event = await eventService.createEvent({
      eventCode: `EVT-BOOK-${randomUUID()}`,
      name: "Symphony Night",
      venue: "Grand Hall",
      category: "concert",
      startsAt: futureDate(96),
      ticketPrice: 750,
      seatsAvailable: 20,
    });

    const booking = await bookingService.bookTickets({
      userId: user.id,
      eventId: event.id,
      tickets: 3,
    });

    expect(booking.userId).toBe(user.id);
    expect(booking.eventId).toBe(event.id);
    expect(booking.tickets).toBe(3);
    expect(booking.totalPrice).toBe(2250);
    expect(booking.status).toBe("confirmed");
    expect(booking.bookedAt).toBeDefined();

    const updatedEvent = await db.orm.Event
      .where({ id: event.id })
      .first();
    expect(updatedEvent?.seatsAvailable).toBe(17);
  });

  it("rejects cancellation when requested by a user who did not make the booking", async () => {
    const eventService = new EventService();
    const bookingService = new BookingService();

    const owner = await db.orm.User.create({
      email: `owner-${randomUUID()}@example.com`,
      name: "Booking Owner",
    });
    const otherUser = await db.orm.User.create({
      email: `other-${randomUUID()}@example.com`,
      name: "Other User",
    });

    const event = await eventService.createEvent({
      eventCode: `EVT-CXL-${randomUUID()}`,
      name: "Comedy Gala",
      venue: "City Hall",
      category: "theatre",
      startsAt: futureDate(48),
      ticketPrice: 400,
      seatsAvailable: 30,
    });

    const booking = await bookingService.bookTickets({
      userId: owner.id,
      eventId: event.id,
      tickets: 2,
    });

    await expect(
      bookingService.cancelBooking(booking.id, otherUser.id)
    ).rejects.toThrow(/only the user who made|unauthorized|not allowed/i);
  });

  it("rejects cancelling a booking after the event has started", async () => {
    const eventService = new EventService();
    const bookingService = new BookingService();

    const user = await db.orm.User.create({
      email: `started-${randomUUID()}@example.com`,
      name: "Late Canceller",
    });

    const event = await eventService.createEvent({
      eventCode: `EVT-LATE-${randomUUID()}`,
      name: "Workshop",
      venue: "Tech Hub",
      category: "workshop",
      startsAt: futureDate(24),
      ticketPrice: 250,
      seatsAvailable: 15,
    });

    const booking = await bookingService.bookTickets({
      userId: user.id,
      eventId: event.id,
      tickets: 2,
    });

    await db.orm.Event
      .where({ id: event.id })
      .update({ startsAt: new Date(Date.now() - 10 * 60 * 1000) });

    await expect(
      bookingService.cancelBooking(booking.id, user.id)
    ).rejects.toThrow(/before the event starts|already started|past event/i);
  });

  it("cancels a confirmed booking before start, restores seatsAvailable, and blocks double cancellation", async () => {
    const eventService = new EventService();
    const bookingService = new BookingService();

    const user = await db.orm.User.create({
      email: `cxl-${randomUUID()}@example.com`,
      name: "Canceller",
    });

    const event = await eventService.createEvent({
      eventCode: `EVT-REST-${randomUUID()}`,
      name: "Film Screening",
      venue: "Cinema",
      category: "cinema",
      startsAt: futureDate(36),
      ticketPrice: 350,
      seatsAvailable: 10,
    });

    const booking = await bookingService.bookTickets({
      userId: user.id,
      eventId: event.id,
      tickets: 4,
    });

    const cancelled = await bookingService.cancelBooking(booking.id, user.id);
    expect(cancelled.status).toBe("cancelled");

    const restoredEvent = await db.orm.Event
      .where({ id: event.id })
      .first();
    expect(restoredEvent?.seatsAvailable).toBe(10);

    await expect(
      bookingService.cancelBooking(booking.id, user.id)
    ).rejects.toThrow(/already cancelled|cannot be cancelled twice/i);
  });
});
