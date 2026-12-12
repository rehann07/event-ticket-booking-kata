import { describe, it, expect, beforeEach } from "vitest";
import { randomUUID } from "node:crypto";
import { db } from "../src/prisma/db.js";
import { BookingService } from "../src/services/bookingService.js";
import { EventService } from "../src/services/eventService.js";

describe("BookingService", () => {
  let bookingService: BookingService;
  let eventService: EventService;
  let userId: number;
  let otherUserId: number;

  beforeEach(async () => {
    bookingService = new BookingService();
    eventService = new EventService();

    const u1 = await db.orm.User.create({
      email: `user1-${randomUUID()}@example.com`,
      name: "Attendee One",
    });
    const u2 = await db.orm.User.create({
      email: `user2-${randomUUID()}@example.com`,
      name: "Attendee Two",
    });

    userId = u1.id;
    otherUserId = u2.id;
  });

  async function createUpcomingEvent(seatsAvailable = 20, ticketPrice = 500, hoursAhead = 48) {
    return eventService.createEvent({
      eventCode: `EVT-${randomUUID()}`,
      name: "Solapur Tech Summit",
      venue: "Convention Hall",
      category: "conference",
      startsAt: new Date(Date.now() + hoursAhead * 60 * 60 * 1000),
      ticketPrice,
      seatsAvailable,
    });
  }

  it("books tickets, calculates totalPrice, stores confirmed status, and decrements seatsAvailable", async () => {
    const event = await createUpcomingEvent(20, 500);

    const booking = await bookingService.bookTickets({
      userId,
      eventId: event.id,
      tickets: 3,
    });

    expect(booking.userId).toBe(userId);
    expect(booking.eventId).toBe(event.id);
    expect(booking.tickets).toBe(3);
    expect(booking.totalPrice).toBe(1500);
    expect(booking.status).toBe("confirmed");

    const updatedEvent = await db.orm.Event.where({ id: event.id }).first();
    expect(updatedEvent?.seatsAvailable).toBe(17);
  });

  it("rejects non-whole or less-than-1 ticket counts without changing seatsAvailable", async () => {
    const event = await createUpcomingEvent(10, 200);

    await expect(
      bookingService.bookTickets({ userId, eventId: event.id, tickets: 0 })
    ).rejects.toThrow(/at least 1|whole number/i);

    await expect(
      bookingService.bookTickets({ userId, eventId: event.id, tickets: -2 })
    ).rejects.toThrow(/at least 1|whole number/i);

    await expect(
      bookingService.bookTickets({ userId, eventId: event.id, tickets: 1.5 })
    ).rejects.toThrow(/whole number/i);

    const updatedEvent = await db.orm.Event.where({ id: event.id }).first();
    expect(updatedEvent?.seatsAvailable).toBe(10);
  });

  it("rejects booking when requested tickets exceed seatsAvailable without changing seats", async () => {
    const event = await createUpcomingEvent(4, 300);

    await expect(
      bookingService.bookTickets({ userId, eventId: event.id, tickets: 5 })
    ).rejects.toThrow(/exceed seats available|not enough seats/i);

    const updatedEvent = await db.orm.Event.where({ id: event.id }).first();
    expect(updatedEvent?.seatsAvailable).toBe(4);
  });

  it("rejects booking a past event or an event that has already started", async () => {
    const pastEvent = await createUpcomingEvent(25, 400, -2);

    await expect(
      bookingService.bookTickets({ userId, eventId: pastEvent.id, tickets: 1 })
    ).rejects.toThrow(/past event|already started/i);

    const updatedEvent = await db.orm.Event.where({ id: pastEvent.id }).first();
    expect(updatedEvent?.seatsAvailable).toBe(25);
  });

  it("rejects booking for a non-existent event", async () => {
    await expect(
      bookingService.bookTickets({ userId, eventId: 999999, tickets: 1 })
    ).rejects.toThrow(/event not found/i);
  });

  it("allows the booking owner to cancel before event start and restores seatsAvailable", async () => {
    const event = await createUpcomingEvent(15, 250, 72);
    const booking = await bookingService.bookTickets({
      userId,
      eventId: event.id,
      tickets: 4,
    });

    const cancelled = await bookingService.cancelBooking(booking.id, userId);

    expect(cancelled).not.toBeNull();
    expect(cancelled?.status).toBe("cancelled");

    const updatedEvent = await db.orm.Event.where({ id: event.id }).first();
    expect(updatedEvent?.seatsAvailable).toBe(15);
  });

  it("prevents a different user from cancelling someone else's booking", async () => {
    const event = await createUpcomingEvent(15, 250, 72);
    const booking = await bookingService.bookTickets({
      userId,
      eventId: event.id,
      tickets: 2,
    });

    await expect(
      bookingService.cancelBooking(booking.id, otherUserId)
    ).rejects.toThrow(/only the user who made the booking/i);

    const updatedEvent = await db.orm.Event.where({ id: event.id }).first();
    expect(updatedEvent?.seatsAvailable).toBe(13);
  });

  it("prevents cancelling an already-cancelled booking a second time", async () => {
    const event = await createUpcomingEvent(15, 250, 72);
    const booking = await bookingService.bookTickets({
      userId,
      eventId: event.id,
      tickets: 2,
    });

    await bookingService.cancelBooking(booking.id, userId);

    await expect(
      bookingService.cancelBooking(booking.id, userId)
    ).rejects.toThrow(/already cancelled/i);

    const updatedEvent = await db.orm.Event.where({ id: event.id }).first();
    expect(updatedEvent?.seatsAvailable).toBe(15);
  });

  it("prevents cancelling a booking once the event has already started", async () => {
    const event = await createUpcomingEvent(15, 250, 1);
    const booking = await bookingService.bookTickets({
      userId,
      eventId: event.id,
      tickets: 2,
    });

    await db.orm.Event.where({ id: event.id }).update({
      startsAt: new Date(Date.now() - 10 * 60 * 1000),
    });

    await expect(
      bookingService.cancelBooking(booking.id, userId)
    ).rejects.toThrow(/before the event starts/i);

    const updatedEvent = await db.orm.Event.where({ id: event.id }).first();
    expect(updatedEvent?.seatsAvailable).toBe(13);
  });
});
