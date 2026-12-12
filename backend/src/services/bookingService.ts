import { db } from "../prisma/db.js";

export interface BookTicketsInput {
  userId: number;
  eventId: number;
  tickets: number;
}

export class BookingService {
  async bookTickets(input: BookTicketsInput) {
    if (!Number.isInteger(input.tickets) || input.tickets < 1) {
      throw new Error("Ticket count must be a whole number of at least 1");
    }

    const event = await db.orm.Event
      .where({ id: input.eventId })
      .first();

    if (!event) {
      throw new Error("Event not found");
    }

    if (new Date(event.startsAt).getTime() <= Date.now()) {
      throw new Error("Cannot book tickets for a past event or an event that has already started");
    }

    if (input.tickets > event.seatsAvailable) {
      throw new Error("Requested tickets exceed seats available");
    }

    const booking = await db.orm.Booking.create({
      userId: input.userId,
      eventId: input.eventId,
      tickets: input.tickets,
      totalPrice: event.ticketPrice * input.tickets,
      status: "confirmed",
    });

    await db.orm.Event
      .where({ id: event.id })
      .update({
        seatsAvailable: event.seatsAvailable - input.tickets,
      });

    return booking;
  }

  async cancelBooking(bookingId: number, userId: number) {
    const booking = await db.orm.Booking
      .where({ id: bookingId })
      .first();

    if (!booking) {
      throw new Error("Booking not found");
    }

    if (booking.userId !== userId) {
      throw new Error("Only the user who made the booking can cancel it");
    }

    if (booking.status === "cancelled") {
      throw new Error("Booking is already cancelled and cannot be cancelled twice");
    }

    const event = await db.orm.Event
      .where({ id: booking.eventId })
      .first();

    if (!event) {
      throw new Error("Event not found");
    }

    if (new Date(event.startsAt).getTime() <= Date.now()) {
      throw new Error("Bookings can only be cancelled before the event starts");
    }

    const updatedBooking = await db.orm.Booking
      .where({ id: booking.id })
      .update({ status: "cancelled" });

    await db.orm.Event
      .where({ id: event.id })
      .update({
        seatsAvailable: event.seatsAvailable + booking.tickets,
      });

    return updatedBooking;
  }
}
